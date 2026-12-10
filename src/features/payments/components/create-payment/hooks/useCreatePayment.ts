import { useEffect, useMemo, useRef, useState } from "react";
import { useLeaveGuard } from "@/components/common/LeaveGuard";
import { useFormik } from "formik";
import * as Yup from "yup";
import { MAX_LENGTH, TOO_LONG } from "@/shared/constants/input-limits";
import { useNavigate, useSearchParams } from "react-router-dom";
import { RouteConstants } from "@/shared/constants/routes";
import { useDebounce } from "@/hooks/useDebounce";
import { useGetAllCustomersQuery } from "@/features/customers/api";
import {
  useGetAllInvoicesQuery,
  useGetInvoiceByIdQuery,
  useCollectInvoicePaymentMutation,
} from "@/features/invoices/api/query";
import { useGetOrganizationDetails } from "@/features/settings/api";
import { accountFieldForSave } from "@/features/settings/components/account-details/AccountSelect";
import {
  useCreatePaymentMutation,
  useGetPaymentByIdQuery,
  useUpdatePaymentMutation,
} from "../../../api/query";
import {
  PaymentModeDto,
  PaymentReceivedStatusDto,
  type CreatePaymentPayload,
  type IPaymentReceived,
} from "@/shared/interface/payment";
import type { IInvoiceResponse } from "@/shared/interface/invoice";

export interface AllocationRow {
  invoiceId: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  balance: number;
  amountApplied: string;
  /** The invoice's pay-into account; undefined when the row doesn't know it. */
  bankAccountId?: string | null;
}

export interface CreatePaymentFormValues {
  customerId: string;
  customerName: string;
  paymentNumber: string;
  referenceNumber: string;
  date: string;
  mode: PaymentModeDto;
  status: PaymentReceivedStatusDto;
  currencyCode: string;
  exchangeRate: string;
  amount: string;
  bankCharges: string;
  depositToAccountId: string;
  depositToName: string;
  notes: string;
  allocations: AllocationRow[];
}

const today = new Date().toISOString().split("T")[0];

export const PAYMENT_MODE_OPTIONS = [
  { label: "Cash", value: PaymentModeDto.CASH },
  { label: "Bank Transfer", value: PaymentModeDto.BANK_TRANSFER },
  { label: "Card / POS", value: PaymentModeDto.CARD },
  { label: "Mobile Money", value: PaymentModeDto.MOBILE_MONEY },
  { label: "Cheque", value: PaymentModeDto.CHEQUE },
  { label: "Online", value: PaymentModeDto.ONLINE },
  { label: "Other", value: PaymentModeDto.OTHER },
];

export const PAYMENT_STATUS_OPTIONS = [
  { label: "Draft", value: PaymentReceivedStatusDto.DRAFT },
  { label: "Confirmed", value: PaymentReceivedStatusDto.CONFIRMED },
];

const validationSchema = Yup.object({
  customerId: Yup.string().required("Customer is required"),
  date: Yup.string().required("Payment date is required"),
  mode: Yup.string().required("Payment mode is required"),
  amount: Yup.number()
    .typeError("Amount must be a number")
    .moreThan(0, "Amount must be greater than 0")
    .required("Amount is required"),
  bankCharges: Yup.number()
    .typeError("Bank charges must be a number")
    .min(0, "Cannot be negative"),
  exchangeRate: Yup.number()
    .typeError("Exchange rate must be a number")
    .moreThan(0, "Exchange rate must be greater than 0"),
  referenceNumber: Yup.string().max(MAX_LENGTH.reference, TOO_LONG),
  notes: Yup.string().max(MAX_LENGTH.notes, TOO_LONG),
});

const toNum = (v: string | number | null | undefined) => Number(v ?? 0) || 0;

export function useCreatePayment() {
  const navigate = useNavigate();
  // "Leave this payment?" (LeaveGuard): once saved, the guard lets it go.
  const releaseRef = useRef<() => void>(() => undefined);
  const afterSave = (path: string) => {
    releaseRef.current();
    navigate(path);
  };
  const [searchParams] = useSearchParams();
  const presetInvoiceId = searchParams.get("invoiceId") ?? "";
  const editPaymentId = searchParams.get("paymentId") ?? "";
  const isEditMode = Boolean(editPaymentId);
  const isPresetMode = Boolean(presetInvoiceId) && !isEditMode;

  const { mutateAsync, isPending } = useCreatePaymentMutation();
  const { mutateAsync: updateMutate, isPending: isUpdating } =
    useUpdatePaymentMutation();
  const { mutateAsync: collectMutate, isPending: isCollecting } =
    useCollectInvoicePaymentMutation();
  const { data: orgData } = useGetOrganizationDetails();
  const orgCurrency = orgData?.data?.currency || "NGN";

  // Preset flow: recording against a specific invoice (from its detail page).
  const presetInvoiceQuery = useGetInvoiceByIdQuery(presetInvoiceId);
  const presetInvoice = presetInvoiceQuery.data?.data as
    | IInvoiceResponse
    | undefined;

  // Edit flow: editing an existing payment (?paymentId=).
  const editPaymentQuery = useGetPaymentByIdQuery(editPaymentId);
  const editPayment = editPaymentQuery.data?.data as
    | IPaymentReceived
    | undefined;

  // ─── Customers (searchable) ─────────────────────────────────────────────
  const [customerSearch, setCustomerSearch] = useState("");
  const debouncedSearch = useDebounce(customerSearch, 400);
  const customersQuery = useGetAllCustomersQuery({
    page: 1,
    limit: 30,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });
  const customers = useMemo(
    () => customersQuery.data?.data ?? [],
    [customersQuery.data?.data],
  );
  // Cache so the chosen customer name survives a changing search list.
  const [customerCache, setCustomerCache] = useState<
    Record<string, { id: string; name: string }>
  >({});
  useEffect(() => {
    if (!customers.length) return;
    setCustomerCache((prev) => {
      const next = { ...prev };
      customers.forEach((c) => {
        next[c.id] = { id: c.id, name: c.displayName };
      });
      return next;
    });
  }, [customers]);

  const customerOptions = useMemo(
    () => customers.map((c) => ({ label: c.displayName, value: c.id })),
    [customers],
  );

  const formik = useFormik<CreatePaymentFormValues>({
    enableReinitialize: false,
    validationSchema,
    initialValues: {
      customerId: "",
      customerName: "",
      paymentNumber: "",
      referenceNumber: "",
      date: today,
      mode: PaymentModeDto.BANK_TRANSFER,
      status: PaymentReceivedStatusDto.CONFIRMED,
      currencyCode: orgCurrency,
      exchangeRate: "1",
      amount: "",
      bankCharges: "0",
      depositToAccountId: "",
      depositToName: "",
      notes: "",
      allocations: [],
    },
    onSubmit: async (values) => {
      const amount = toNum(values.amount);

      // Invoice-driven flow: let the server split the amount across any
      // balances brought forward onto this invoice (oldest first) and then the
      // invoice itself. Sending hand-built allocations here would under-apply
      // the payment, because this form only knows this invoice's own balance.
      if (isPresetMode && presetInvoice) {
        const response = await collectMutate({
          id: presetInvoice.id,
          payload: {
            amount,
            date: values.date,
            mode: values.mode,
            ...(values.referenceNumber
              ? { referenceNumber: values.referenceNumber }
              : {}),
            ...(values.notes ? { notes: values.notes } : {}),
            ...(values.depositToAccountId
              ? { depositToAccountId: values.depositToAccountId }
              : {}),
          },
        });
        afterSave(
          RouteConstants.payments.detail.generate({ id: response?.data?.id }),
        );
        return;
      }

      const amountApplied = values.allocations.reduce(
        (sum, a) => sum + toNum(a.amountApplied),
        0,
      );

      const payload: CreatePaymentPayload = {
        paymentNumber: values.paymentNumber,
        referenceNumber: values.referenceNumber,
        customerId: values.customerId,
        customerName: values.customerName,
        customer: { id: values.customerId, name: values.customerName },
        date: values.date,
        mode: values.mode,
        status: values.status,
        currencyCode: values.currencyCode,
        exchangeRate: toNum(values.exchangeRate) || 1,
        amount,
        bankCharges: toNum(values.bankCharges),
        depositToAccountId: accountFieldForSave(
          values.depositToAccountId,
          isEditMode
            ? { original: editPayment?.depositToAccountId }
            : undefined,
        ),
        depositToName: values.depositToName,
        notes: values.notes,
        allocations: values.allocations
          .filter((a) => toNum(a.amountApplied) > 0)
          .map((a) => ({
            invoiceId: a.invoiceId,
            amountApplied: toNum(a.amountApplied),
          })),
        amountApplied,
        unusedAmount: Math.max(0, amount - amountApplied),
      };

      if (isEditMode) {
        const response = await updateMutate({ id: editPaymentId, payload });
        afterSave(
          RouteConstants.payments.detail.generate({ id: response?.data?.id }),
        );
      } else {
        const response = await mutateAsync(payload);
        afterSave(
          RouteConstants.payments.detail.generate({ id: response?.data?.id }),
        );
      }
      // navigate(RouteConstants.payments.base.path);
    },
  });

  const { values, setFieldValue } = formik;

  // ─── Outstanding invoices for the selected customer (manual flow) ───────
  const invoicesQuery = useGetAllInvoicesQuery(
    { customerId: values.customerId, page: 1, limit: 100 },
    { enabled: Boolean(values.customerId) && !isPresetMode },
  );
  const outstandingInvoices = useMemo(
    () =>
      // The list endpoint returns the rich invoice shape, but the service is
      // typed with the legacy `Invoice`; cast to the real response type.
      (
        (invoicesQuery.data?.data ?? []) as unknown as IInvoiceResponse[]
      ).filter((inv) => toNum(inv.balance) > 0),
    [invoicesQuery.data?.data],
  );

  // Manual flow: rebuild allocation rows when the customer's invoices load.
  useEffect(() => {
    if (isPresetMode || isEditMode) return;
    const rows: AllocationRow[] = outstandingInvoices.map((inv) => ({
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      invoiceDate: inv.date,
      dueDate: inv.dueDate,
      balance: toNum(inv.balance),
      amountApplied: "",
      bankAccountId: inv.bankAccountId ?? null,
    }));
    setFieldValue("allocations", rows);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outstandingInvoices, isPresetMode]);

  // Edit flow: prefill the form from the existing payment (once it loads).
  const editApplied = useRef(false);
  useEffect(() => {
    if (!isEditMode || !editPayment || editApplied.current) return;
    editApplied.current = true;
    formik.setValues({
      customerId: editPayment.customerId,
      customerName:
        editPayment.customerName || editPayment.client?.displayName || "",
      paymentNumber: editPayment.paymentNumber ?? "",
      referenceNumber: editPayment.referenceNumber ?? "",
      date: editPayment.date ? editPayment.date.split("T")[0] : today,
      mode: editPayment.mode,
      status:
        (editPayment.status as unknown as PaymentReceivedStatusDto) ??
        PaymentReceivedStatusDto.CONFIRMED,
      currencyCode: editPayment.currencyCode || orgCurrency,
      exchangeRate: editPayment.exchangeRate || "1",
      amount: editPayment.amount ?? "",
      bankCharges: editPayment.bankCharges ?? "0",
      depositToAccountId: editPayment.depositToAccountId ?? "",
      depositToName: editPayment.depositToName ?? "",
      notes: editPayment.notes ?? "",
      allocations: (editPayment.allocations ?? []).map((a) => ({
        invoiceId: a.invoiceId,
        invoiceNumber: a.invoice?.invoiceNumber ?? "",
        invoiceDate: a.invoice?.date ?? "",
        dueDate: a.invoice?.dueDate ?? "",
        // restore the pre-payment balance so the applied amount stays within max
        balance: toNum(a.invoice?.balance) + toNum(a.amountApplied),
        amountApplied: a.amountApplied ?? "",
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode, editPayment]);

  // Edit flow: once the customer's invoices load, widen the allocation rows to
  // every outstanding invoice (so the user can re-allocate), pre-filling the
  // amounts this payment already applied. The balance shown is the pre-payment
  // balance (current balance + what this payment applied), since a PUT reverses
  // the old allocations before applying the new set.
  const editAllocationsMerged = useRef(false);
  useEffect(() => {
    if (!isEditMode || !editPayment || editAllocationsMerged.current) return;
    if (invoicesQuery.isFetching || !invoicesQuery.data) return;
    editAllocationsMerged.current = true;

    const existingApplied = new Map(
      (editPayment.allocations ?? []).map((a) => [
        a.invoiceId,
        toNum(a.amountApplied),
      ]),
    );

    // Union of the customer's outstanding invoices and the invoices this
    // payment is already applied to (the latter may now show a zero balance
    // because this payment settled them, so they'd be missing otherwise).
    const rowByInvoice = new Map<string, AllocationRow>();

    outstandingInvoices.forEach((inv) => {
      const applied = existingApplied.get(inv.id) ?? 0;
      rowByInvoice.set(inv.id, {
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        invoiceDate: inv.date,
        dueDate: inv.dueDate,
        balance: toNum(inv.balance) + applied,
        amountApplied: applied > 0 ? String(applied) : "",
        bankAccountId: inv.bankAccountId ?? null,
      });
    });

    (editPayment.allocations ?? []).forEach((a) => {
      if (rowByInvoice.has(a.invoiceId)) return;
      const applied = toNum(a.amountApplied);
      rowByInvoice.set(a.invoiceId, {
        invoiceId: a.invoiceId,
        invoiceNumber: a.invoice?.invoiceNumber ?? "",
        invoiceDate: a.invoice?.date ?? "",
        dueDate: a.invoice?.dueDate ?? "",
        balance: toNum(a.invoice?.balance) + applied,
        amountApplied: applied > 0 ? String(applied) : "",
      });
    });

    setFieldValue("allocations", Array.from(rowByInvoice.values()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode, editPayment, invoicesQuery.isFetching, invoicesQuery.data]);

  // Preset flow: lock the form to the invoice from the URL.
  const presetBalance = toNum(presetInvoice?.balance);
  // Balances carried onto this invoice are settled by the same payment, so the
  // amount actually collectable is the invoice's balance plus those.
  const presetBroughtForward = useMemo(
    () => presetInvoice?.broughtForward ?? [],
    [presetInvoice?.broughtForward],
  );
  const presetBroughtForwardTotal =
    presetInvoice?.broughtForwardTotal != null
      ? Number(presetInvoice.broughtForwardTotal) || 0
      : presetBroughtForward.reduce((sum, c) => sum + toNum(c.balance), 0);
  const presetDueNow =
    presetInvoice?.totalDueNow != null
      ? Number(presetInvoice.totalDueNow) || 0
      : presetBalance + presetBroughtForwardTotal;

  const presetApplied = useRef(false);
  useEffect(() => {
    if (!isPresetMode || !presetInvoice || presetApplied.current) return;
    presetApplied.current = true;
    const name =
      presetInvoice.client?.displayName || presetInvoice.customerName || "";
    setFieldValue("customerId", presetInvoice.customerId);
    setFieldValue("customerName", name);
    if (presetInvoice.currencyCode)
      setFieldValue("currencyCode", presetInvoice.currencyCode);
    setFieldValue("amount", presetDueNow ? String(presetDueNow) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPresetMode, presetInvoice]);

  // The preset flow deliberately keeps `allocations` empty: POST /collect
  // splits the amount server-side across the brought-forward invoices and this
  // one, which is knowledge this form doesn't have.

  const handleSelectCustomer = (id: string) => {
    setFieldValue("customerId", id);
    setFieldValue("customerName", customerCache[id]?.name ?? "");
  };

  // Cash and non-cash default to different accounts, so switching between
  // them moves the picker to the new default — unless the user chose an
  // account by hand on this form.
  const depositPickedRef = useRef(false);
  const handleModeChange = (mode: PaymentModeDto) => {
    const wasCash = values.mode === PaymentModeDto.CASH;
    setFieldValue("mode", mode);
    if (
      wasCash !== (mode === PaymentModeDto.CASH) &&
      !depositPickedRef.current
    ) {
      setFieldValue("depositToAccountId", "");
    }
  };

  const handleSelectDepositAccount = (id: string) => {
    depositPickedRef.current = true;
    setFieldValue("depositToAccountId", id);
  };

  // Non-cash money defaults to the account the paid invoices name, when they
  // all name the same one (the server's rule) — preview it in the picker.
  const depositFallbackAccountId = useMemo(() => {
    if (isPresetMode) {
      // Brought-forward invoices are paid too and their accounts aren't known
      // here, so only preview the invoice's account when it's paid alone.
      return presetBroughtForward.length
        ? null
        : (presetInvoice?.bankAccountId ?? null);
    }
    const paid = values.allocations.filter((a) => toNum(a.amountApplied) > 0);
    if (!paid.length || paid.some((a) => a.bankAccountId === undefined)) {
      return null;
    }
    const ids = new Set(paid.map((a) => a.bankAccountId));
    return ids.size === 1 ? ([...ids][0] ?? null) : null;
  }, [isPresetMode, presetBroughtForward, presetInvoice, values.allocations]);

  const setAllocationAmount = (index: number, value: string) => {
    const next = values.allocations.map((row, i) =>
      i === index ? { ...row, amountApplied: value } : row,
    );
    setFieldValue("allocations", next);
  };

  /** Distribute the entered amount across outstanding invoices, oldest first. */
  const autoAllocate = () => {
    let remaining = toNum(values.amount);
    const next = values.allocations.map((row) => {
      const apply = Math.min(remaining, row.balance);
      remaining = Math.max(0, remaining - apply);
      return { ...row, amountApplied: apply > 0 ? String(apply) : "" };
    });
    setFieldValue("allocations", next);
  };

  const clearAllocations = () => {
    setFieldValue(
      "allocations",
      values.allocations.map((row) => ({ ...row, amountApplied: "" })),
    );
  };

  const totals = useMemo(() => {
    const amount = toNum(values.amount);
    const amountApplied = values.allocations.reduce(
      (sum, a) => sum + toNum(a.amountApplied),
      0,
    );
    return {
      amount,
      amountApplied,
      unusedAmount: amount - amountApplied,
      overApplied: amountApplied > amount,
    };
  }, [values.amount, values.allocations]);

  // Read-only summary for the preset (invoice-driven) flow.
  const presetSummary = useMemo(() => {
    const amount = toNum(values.amount);

    // Preview of the server's split: brought-forward invoices settle first
    // (oldest first), then this invoice. Mirrors POST /collect so the user sees
    // where the money lands before committing — the server remains the source
    // of truth, and the real allocations come back on the payment.
    let remaining = amount;
    const allocationPreview = [...presetBroughtForward]
      .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))
      .map((prev) => {
        const applied = Math.min(remaining, toNum(prev.balance));
        remaining -= applied;
        return {
          invoiceNumber: prev.invoiceNumber,
          balance: toNum(prev.balance),
          applied,
          isCarried: true,
        };
      });
    const appliedToThis = Math.min(remaining, presetBalance);
    remaining -= appliedToThis;
    allocationPreview.push({
      invoiceNumber: presetInvoice?.invoiceNumber ?? "",
      balance: presetBalance,
      applied: appliedToThis,
      isCarried: false,
    });

    return {
      invoiceNumber: presetInvoice?.invoiceNumber ?? "",
      invoiceDate: presetInvoice?.date ?? "",
      dueDate: presetInvoice?.dueDate ?? "",
      customerName:
        presetInvoice?.client?.displayName || presetInvoice?.customerName || "",
      currencyCode: presetInvoice?.currencyCode || orgCurrency,
      total: toNum(presetInvoice?.total),
      balance: presetBalance,
      broughtForward: presetBroughtForward,
      broughtForwardTotal: presetBroughtForwardTotal,
      dueNow: presetDueNow,
      allocationPreview,
      amount,
      balanceAfter: presetDueNow - Math.min(amount, presetDueNow),
      unusedAmount: remaining,
      overpaid: amount > presetDueNow,
    };
  }, [
    presetInvoice,
    presetBalance,
    presetBroughtForward,
    presetBroughtForwardTotal,
    presetDueNow,
    values.amount,
    orgCurrency,
  ]);

  const handleCancel = () => navigate(RouteConstants.payments.base.path);

  // Asked once a customer or an amount is entered. A payment either came in
  // or it didn't, so there's no draft: keep editing or discard.
  const leaveGuard = useLeaveGuard({
    when:
      !isEditMode &&
      (Boolean(formik.values.customerId) || toNum(formik.values.amount) > 0),
  });
  releaseRef.current = leaveGuard.release;
  // console.log("values is ", formik.values);

  return {
    formik,
    leaveGuard,
    isPending: isPending || isUpdating || isCollecting,
    orgCurrency,
    // edit flow
    isEditMode,
    isLoadingEditPayment: editPaymentQuery.isLoading && isEditMode,
    // preset (invoice-driven) flow
    isPresetMode,
    isLoadingPresetInvoice: presetInvoiceQuery.isLoading && isPresetMode,
    presetInvoiceNotFound:
      isPresetMode && !presetInvoiceQuery.isLoading && !presetInvoice,
    presetSummary,
    // customer
    customerOptions,
    customerSearch,
    setCustomerSearch,
    isSearchingCustomers: customersQuery.isFetching,
    handleSelectCustomer,
    // deposit
    handleModeChange,
    handleSelectDepositAccount,
    depositFallbackAccountId,
    // allocations
    isLoadingInvoices: invoicesQuery.isFetching,
    setAllocationAmount,
    autoAllocate,
    clearAllocations,
    totals,
    handleCancel,
  };
}
