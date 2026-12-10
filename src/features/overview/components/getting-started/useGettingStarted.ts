import { useState } from "react";
import { useGetCurrentUserQuery } from "@/features/auth/api";
import { useGetAllCustomersQuery } from "@/features/customers/api/query";
import { useGetItemsQuery } from "@/features/items/api/query";
import { useGetAllInvoicesQuery } from "@/features/invoices/api/query";
import { useGetPaymentsQuery } from "@/features/payments/api/query";
import { useGetOrganizationBankAccounts } from "@/features/settings/api/query";
import { usePermissions } from "@/hooks/usePermissions";
import { RouteConstants } from "@/shared/constants/routes";
import storage from "@/utils/storage";

/** The card shows for this long after the business signs up. */
const SHOW_FOR_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** One of each is enough to know a step is done. */
const ONE = { page: 1, limit: 1 } as const;

export interface GettingStartedStep {
  key: string;
  title: string;
  description: string;
  actionLabel: string;
  to: string;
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
    item: canCreate("items") && canRead("items"),
    invoice: canCreate("invoices") && canRead("invoices"),
    payment: canCreate("payments_received") && canRead("payments_received"),
    branding: canAccess("organizationSettings"),
  };

  const customers = useGetAllCustomersQuery(ONE, {
    enabled: active && may.customer,
  });
  const items = useGetItemsQuery(ONE, { enabled: active && may.item });
  const invoices = useGetAllInvoicesQuery(ONE, {
    enabled: active && may.invoice,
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
  if (may.item) {
    steps.push({
      key: "item",
      title: "Add a service or part you charge for",
      description: "Saved once, then picked on every invoice with its price.",
      actionLabel: "Add item",
      to: RouteConstants.items.create.path,
      done: has(items.data?.meta?.total),
    });
  }
  if (may.invoice) {
    steps.push({
      key: "invoice",
      title: "Create your first invoice",
      description:
        "You can add the customer and items from the invoice itself.",
      actionLabel: "Create invoice",
      to: RouteConstants.invoices.create.path,
      done: has(invoices.data?.meta?.total),
    });
  }
  if (may.payment) {
    steps.push({
      key: "payment",
      title: "Record a payment",
      description: "When a customer pays, so you always know who still owes.",
      actionLabel: "Record payment",
      to: RouteConstants.payments.create.path,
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
    (may.item && items.isLoading) ||
    (may.invoice && invoices.isLoading) ||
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
    dismiss,
  };
}
