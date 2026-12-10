import { useState } from "react";
import { useGetCurrentUserQuery } from "@/features/auth/api";
import { useGetAllCustomersQuery } from "@/features/customers/api/query";
import { useGetAllInvoicesQuery } from "@/features/invoices/api/query";
import { useGetPaymentsQuery } from "@/features/payments/api/query";
import { useGetOrganizationBankAccounts } from "@/features/settings/api/query";
import { usePermissions } from "@/hooks/usePermissions";
import { RouteConstants } from "@/shared/constants/routes";
import { invoiceActions } from "@/features/invoices/utils/invoice-actions";
import storage from "@/utils/storage";

/** The card shows for this long after the business signs up. */
const SHOW_FOR_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** One of each is enough to know a step is done. */
const ONE = { page: 1, limit: 1 } as const;
/** Enough for a new business to pick the invoice a payment is for. */
const RECENT = { page: 1, limit: 50 } as const;

/** An invoice as the list sends it: the fields the payment picker shows. */
interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  customerName?: string;
  dueDate?: string;
  balance?: number | string;
  status?: string;
}

/** An invoice that can take a payment now. */
export interface PayableInvoice {
  id: string;
  invoiceNumber: string;
  customerName: string;
  dueDate?: string;
  balance: number;
}

export interface GettingStartedStep {
  key: string;
  title: string;
  description: string;
  actionLabel: string;
  /** Where the button goes. */
  to?: string;
  /** The button opens a picker instead (the payment step, several invoices). */
  pick?: boolean;
  /** Neither `to` nor `pick`: the button shows, greyed, with this under it. */
  waitingFor?: string;
  done: boolean;
}

/** Businesses (by id) that closed the card on this browser. */
function dismissedOrgs(): string[] {
  const value = storage.getValue<string[]>("getting_started_dismissed");
  return Array.isArray(value) ? value : [];
}

/**
 * The "Get started" checklist for a new business: each step is done once the
 * business really has the record, read from the API, so it can't be ticked by
 * hand and stays right on every device. Only the steps this user can do are
 * listed. Hidden once every step is done, after SHOW_FOR_DAYS, or when closed.
 */
export function useGettingStarted() {
  const { data: user } = useGetCurrentUserQuery();
  const { canCreate, canRead, canAccess } = usePermissions();
  const org = user?.organization;
  const [dismissed, setDismissed] = useState(dismissedOrgs);

  const isNew = Boolean(
    org?.createdAt &&
    Date.now() - new Date(org.createdAt).getTime() < SHOW_FOR_DAYS * DAY_MS,
  );
  const isDismissed = Boolean(org && dismissed.includes(org.id));
  const active = isNew && !isDismissed;

  const may = {
    customer: canCreate("clients") && canRead("clients"),
    invoice: canCreate("invoices") && canRead("invoices"),
    payment: canCreate("payments_received") && canRead("payments_received"),
    branding: canAccess("organizationSettings"),
  };

  const customers = useGetAllCustomersQuery(ONE, {
    enabled: active && may.customer,
  });
  // Also for the payment step, which needs an invoice that can take one.
  const invoices = useGetAllInvoicesQuery(RECENT, {
    enabled: active && canRead("invoices") && (may.invoice || may.payment),
  });
  const payments = useGetPaymentsQuery(ONE, {
    enabled: active && may.payment,
  });
  const banks = useGetOrganizationBankAccounts(
    {},
    { enabled: active && may.branding },
  );

  const has = (total: number | undefined) => (total ?? 0) > 0;
  const hasLogo = Boolean(org?.logoUrl);
  const hasBank = (banks.data?.data?.length ?? 0) > 0;

  const steps: GettingStartedStep[] = [];
  if (may.customer) {
    steps.push({
      key: "customer",
      title: "Add your first customer",
      description: "With their vehicle, so jobs and invoices link to it.",
      actionLabel: "Add customer",
      to: RouteConstants.customers.create.path,
      done: has(customers.data?.meta?.total),
    });
  }
  if (may.invoice) {
    steps.push({
      key: "invoice",
      title: "Create your first invoice",
      // A new business starts with common parts and services already listed
      // (the API seeds them), so there's no "add an item" step.
      description:
        "Common parts and services are already listed: pick them and set your prices.",
      actionLabel: "Create invoice",
      to: RouteConstants.invoices.create.path,
      done: has(invoices.data?.meta?.total),
    });
  }
  // A payment is recorded against an invoice that can take one: sent, not
  // paid off, not void (the invoice page's own rule).
  const rows = (invoices.data?.data ?? []) as unknown as InvoiceRow[];
  const payable: PayableInvoice[] = rows
    .filter((inv) => invoiceActions(inv).recordPayment)
    .map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      customerName: inv.customerName ?? "",
      dueDate: inv.dueDate,
      balance: Number(inv.balance ?? 0),
    }));
  if (may.payment) {
    const only = payable.length === 1 ? payable[0] : undefined;
    steps.push({
      key: "payment",
      title: "Record a payment",
      description: "When a customer pays, so you always know who still owes.",
      actionLabel: "Record payment",
      to: only
        ? `${RouteConstants.payments.create.path}?invoiceId=${only.id}`
        : undefined,
      pick: payable.length > 1,
      waitingFor:
        payable.length > 0
          ? undefined
          : rows.length > 0
            ? "Send your invoice first: a draft can't take a payment."
            : "Create an invoice first.",
      done: has(payments.data?.meta?.total),
    });
  }
  if (may.branding) {
    steps.push({
      key: "branding",
      title: "Add your logo and bank details",
      description: "So your invoices look like yours and show where to pay.",
      actionLabel: hasLogo ? "Add bank account" : "Add logo",
      to: hasLogo
        ? RouteConstants.settings.accountDetails.path
        : RouteConstants.settings.logo.path,
      done: hasLogo && hasBank,
    });
  }

  const loading =
    (may.customer && customers.isLoading) ||
    ((may.invoice || may.payment) && invoices.isLoading) ||
    (may.payment && payments.isLoading) ||
    (may.branding && banks.isLoading);
  const doneCount = steps.filter((s) => s.done).length;
  const allDone = steps.length > 0 && doneCount === steps.length;

  const dismiss = () => {
    if (!org) return;
    const next = [...dismissedOrgs().filter((id) => id !== org.id), org.id];
    storage.setValue("getting_started_dismissed", next);
    setDismissed(next);
  };

  return {
    show: active && !loading && steps.length > 0 && !allDone,
    steps,
    doneCount,
    /** The first step not done: the one the card puts forward. */
    nextKey: steps.find((s) => !s.done)?.key,
    /** Invoices a payment can be recorded against, for the picker. */
    payable,
    dismiss,
  };
}
