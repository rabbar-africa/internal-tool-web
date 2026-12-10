import { todayIso } from "@/utils/date-of-birth";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  Box,
  Button,
  Card,
  Flex,
  Grid,
  HStack,
  Link,
  Stack,
  Text,
} from "@chakra-ui/react";
import { CustomInput } from "@/components/input/CustomInput";
import { CustomSelect } from "@/components/input/CustomSelect";
import { CustomTextArea } from "@/components/input/CustomTextArea";
import { CustomNumberInput } from "@/components/input/CustomNumberInput";
import { CustomFileInput } from "@/components/common/CustomFileInput";
import { SearchCombobox } from "@/components/input/SearchCombobox";
import {
  useGetAllInvoicesQuery,
  useGetInvoiceByIdQuery,
} from "@/features/invoices/api/query";
import type { IInvoiceResponse } from "@/shared/interface/invoice";
import { uploadFile } from "@/features/paperwork/api/service";
import { useGetJobCardsQuery } from "@/features/job-cards/api/query";
import {
  AccountSelect,
  accountFieldForSave,
} from "@/features/settings/components/account-details/AccountSelect";
import { PaymentModeDto } from "@/shared/interface/payment";
import {
  ExpenseVatField,
  paidAmount,
  useExpenseVat,
  vatError,
  vatFromExpense,
  vatPayload,
  type VatValue,
} from "./ExpenseVatField";
import {
  PAYMENT_MODE_OPTIONS,
  type CreateExpensePayload,
  type Expense,
} from "@/shared/interface/expense";
import { ExpenseCategorySelect } from "@/features/expense-categories/components";
import { CATEGORY_KEY } from "@/shared/interface/expense-category";
import { MAX_LENGTH, TOO_LONG } from "@/shared/constants/input-limits";
import { jobCardCustomerName } from "@/shared/interface/job-card";

interface ExpenseFormProps {
  /** Existing expense when editing; omit to create. */
  expense?: Expense;
  /** Preselected job card (e.g. arriving from a job card's expense tab). */
  defaultJobCardId?: string;
  isSubmitting: boolean;
  onSubmit: (payload: CreateExpensePayload) => Promise<void>;
  /** Whether the form has unsaved changes, for the leave dialog. */
  onDirtyChange?: (dirty: boolean) => void;
  onCancel: () => void;
}

const validationSchema = Yup.object({
  name: Yup.string()
    .required("Item name is required")
    .max(MAX_LENGTH.itemName, TOO_LONG),
  description: Yup.string().max(MAX_LENGTH.description, TOO_LONG),
  vendorName: Yup.string().max(MAX_LENGTH.itemName, TOO_LONG),
  notes: Yup.string().max(MAX_LENGTH.notes, TOO_LONG),
  date: Yup.string().required("Date is required"),
  quantity: Yup.number()
    .transform((value, original) => (original === "" ? undefined : value))
    .typeError("Quantity must be a number")
    .moreThan(0, "Quantity must be greater than 0")
    .required("Quantity is required"),
  unitCost: Yup.number()
    .transform((value, original) => (original === "" ? undefined : value))
    .typeError("Unit cost must be a number")
    .min(0, "Unit cost cannot be negative")
    .required("Unit cost is required"),
  // Amount is derived from quantity × unit cost, so it's always present.
  amount: Yup.number()
    .transform((value, original) => (original === "" ? undefined : value))
    .typeError("Amount must be a number")
    .min(0, "Amount cannot be negative")
    .required("Amount is required"),
});

function SectionHeader({
  num,
  title,
  subtitle,
}: {
  num: number;
  title: string;
  subtitle?: string;
}) {
  return (
    <HStack gap="2">
      <Flex
        w="8"
        h="8"
        bg="primary.50"
        rounded="lg"
        align="center"
        justify="center"
      >
        <Text color="primary.300" fontSize="sm" fontWeight="600">
          {num}
        </Text>
      </Flex>
      <Box>
        <Text fontWeight="600" color="gray.500" fontSize=".875rem">
          {title}
        </Text>
        {subtitle && (
          <Text textStyle="xs" color="gray.200">
            {subtitle}
          </Text>
        )}
      </Box>
    </HStack>
  );
}

export function ExpenseForm({
  expense,
  defaultJobCardId,
  isSubmitting,
  onSubmit,
  onDirtyChange,
  onCancel,
}: ExpenseFormProps) {
  const isEdit = Boolean(expense);
  // What it was spent for: one line, several bought together, or none.
  const originalLineIds = useMemo(
    () =>
      expense?.sharedLines?.length
        ? expense.sharedLines.map((line) => line.id)
        : expense?.invoiceLineItemId
          ? [expense.invoiceLineItemId]
          : [],
    [expense?.sharedLines, expense?.invoiceLineItemId],
  );
  // VAT inside the amount, when the business is VAT-registered.
  const { registered: vatRegistered, taxes: vatTaxes } = useExpenseVat();
  const [vat, setVat] = useState<VatValue>(() => vatFromExpense(expense));
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const { data: jobCardsData, isLoading: jobCardsLoading } =
    useGetJobCardsQuery({ limit: 100 });

  const jobCardOptions = useMemo(
    () =>
      (jobCardsData?.data ?? []).map((jobCard) => ({
        label: `${jobCard.jobNumber} — ${jobCardCustomerName(jobCard) || "No customer"}`,
        value: jobCard.id,
      })),
    [jobCardsData?.data],
  );

  // ─── Invoice it was spent for (searchable) ──────────────────────────────
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const invoicesQuery = useGetAllInvoicesQuery({
    page: 1,
    limit: 20,
    ...(invoiceSearch ? { search: invoiceSearch } : {}),
  });
  const invoiceOptions = useMemo(() => {
    // The list endpoint returns the rich invoice shape; the service is typed
    // with the legacy `Invoice`.
    const list = (invoicesQuery.data?.data ??
      []) as unknown as IInvoiceResponse[];
    const options = list.map((invoice) => ({
      label: invoice.invoiceNumber,
      value: invoice.id,
      subLabel:
        invoice.customerName || invoice.client?.displayName || undefined,
    }));
    // Keep the linked invoice selectable while editing, whatever the search.
    if (
      expense?.invoice &&
      !options.some((option) => option.value === expense.invoice?.id)
    ) {
      options.unshift({
        label: expense.invoice.invoiceNumber,
        value: expense.invoice.id,
        subLabel: undefined,
      });
    }
    return options;
  }, [invoicesQuery.data?.data, expense?.invoice]);

  const today = new Date().toISOString().split("T")[0];

  /** Whether what it was spent for differs from what was saved. */
  const linesChanged = (values: {
    invoiceId: string;
    invoiceLineItemIds: string[];
  }) => {
    if (!expense) return values.invoiceLineItemIds.length > 0;
    // On another invoice, the old lines can't be what it covers now.
    if (values.invoiceId !== (expense.invoiceId ?? "")) return true;
    const before = new Set(originalLineIds);
    return (
      values.invoiceLineItemIds.length !== before.size ||
      values.invoiceLineItemIds.some((id) => !before.has(id))
    );
  };

  const formik = useFormik({
    initialValues: {
      date: expense?.date ? expense.date.slice(0, 10) : today,
      name: expense?.name ?? "",
      description: expense?.description ?? "",
      // "" = not chosen: the picker shows Parts, which the API files it under.
      categoryId: expense?.categoryId ?? "",
      jobCardId: expense?.jobCardId ?? defaultJobCardId ?? "",
      invoiceId: expense?.invoiceId ?? "",
      invoiceLineItemIds: originalLineIds,
      vendorName: expense?.vendorName ?? "",
      quantity: expense ? String(Number(expense.quantity)) : "1",
      unitCost: expense ? String(Number(expense.unitCost)) : "",
      amount: expense ? String(Number(expense.amount)) : "",
      paymentMode: (expense?.paymentMode ?? "") as PaymentModeDto | "",
      paidThroughAccountId: expense?.paidThroughAccountId ?? "",
      notes: expense?.notes ?? "",
    },
    enableReinitialize: true,
    validationSchema,
    onSubmit: async (values) => {
      if (vatRegistered && vatError(vat, Number(values.amount) || 0)) return;
      let receipt: Partial<CreateExpensePayload> = {};
      if (receiptFile) {
        setIsUploading(true);
        try {
          const uploaded = await uploadFile(receiptFile, "expenses");
          receipt = {
            fileUrl: uploaded.fileUrl,
            fileName: uploaded.fileName,
            fileType: uploaded.fileType,
            fileSize: uploaded.fileSize,
          };
        } finally {
          setIsUploading(false);
        }
      }

      await onSubmit({
        date: values.date,
        name: values.name,
        description: values.description || undefined,
        categoryId: values.categoryId || undefined,
        // A linked expense takes the invoice's job card; sending one could
        // only disagree with it (a 400).
        jobCardId: values.invoiceId ? undefined : values.jobCardId || undefined,
        // Same "send only what changed, null to unlink" rule as accounts.
        invoiceId: accountFieldForSave(
          values.invoiceId,
          expense ? { original: expense.invoiceId } : undefined,
        ),
        // Sent only when it changed: it replaces everything the expense
        // covered, so leaving it out keeps a group exactly as it was.
        ...(values.invoiceId && linesChanged(values)
          ? { invoiceLineItemIds: values.invoiceLineItemIds }
          : {}),
        vendorName: values.vendorName || undefined,
        quantity: values.quantity ? Number(values.quantity) : undefined,
        unitCost: values.unitCost ? Number(values.unitCost) : undefined,
        // What was paid: the price, plus VAT when it was typed before VAT.
        amount: values.amount
          ? paidAmount(vat, Number(values.amount), {
              registered: vatRegistered,
              taxes: vatTaxes,
            })
          : undefined,
        paymentMode: values.paymentMode || undefined,
        paidThroughAccountId: accountFieldForSave(
          values.paidThroughAccountId,
          expense ? { original: expense.paidThroughAccountId } : undefined,
        ),
        notes: values.notes || undefined,
        ...vatPayload(vat, {
          registered: vatRegistered,
          original: expense,
          price: Number(values.amount) || 0,
          taxes: vatTaxes,
        }),
        ...receipt,
      });
    },
  });

  // Tells the page there are unsaved changes ("Leave this …?").
  useEffect(() => {
    onDirtyChange?.(formik.dirty);
  }, [formik.dirty, onDirtyChange]);

  // Total amount is always derived from quantity × unit cost — the amount field
  // is read-only, so unit cost (not amount) is the value the user enters.
  const computeAmount = (quantity: string, unitCost: string) => {
    const qty = Number(quantity) || 0;
    const cost = Number(unitCost) || 0;
    const total = qty * cost;
    return total ? String(total) : "";
  };

  const handleQuantityChange = (raw: string) => {
    formik.setFieldValue("quantity", raw);
    formik.setFieldValue("amount", computeAmount(raw, formik.values.unitCost));
  };

  const handleUnitCostChange = (raw: string) => {
    formik.setFieldValue("unitCost", raw);
    formik.setFieldValue("amount", computeAmount(formik.values.quantity, raw));
  };

  // Cash and non-cash default to different accounts, so switching between
  // them moves the picker to the new default — unless the user chose an
  // account by hand on this form.
  const accountPickedRef = useRef(false);
  const handlePaymentModeChange = (mode: string) => {
    const wasCash = formik.values.paymentMode === PaymentModeDto.CASH;
    const isCash = mode === PaymentModeDto.CASH;
    formik.setFieldValue("paymentMode", mode);
    if (wasCash !== isCash && !accountPickedRef.current) {
      formik.setFieldValue("paidThroughAccountId", "");
    }
  };

  // The chosen invoice's items, and the job card it belongs to.
  const { data: linkedInvoiceData } = useGetInvoiceByIdQuery(
    formik.values.invoiceId,
  );
  const linkedInvoice = formik.values.invoiceId
    ? linkedInvoiceData?.data
    : undefined;
  const lineItemOptions = useMemo(
    () =>
      (linkedInvoice?.lineItems ?? []).map((line) => ({
        label: line.name,
        value: line.id,
      })),
    [linkedInvoice?.lineItems],
  );

  /** The name an expense gets from its lines: theirs, joined in invoice order. */
  const defaultNameFor = (ids: string[]) =>
    lineItemOptions
      .filter((line) => ids.includes(line.value))
      .map((line) => line.label)
      .join(", ");

  // Picking items is how a group gains or loses one. A name that was only
  // ever the items' names follows them; one somebody typed stays.
  const handleLinesChange = (ids: string[]) => {
    const previous = formik.values.invoiceLineItemIds;
    const name = formik.values.name.trim();
    if (ids.length && (!name || name === defaultNameFor(previous))) {
      formik.setFieldValue("name", defaultNameFor(ids));
    }
    formik.setFieldValue("invoiceLineItemIds", ids);
  };

  const isBusy = isSubmitting || isUploading;

  return (
    <form onSubmit={formik.handleSubmit}>
      <Stack gap="5">
        {/* Section 1: Expense Details */}
        <Card.Root borderWidth="1px" borderColor="gray.75" shadow="none">
          <Card.Header pb="0">
            <SectionHeader
              num={1}
              title="Expense Details"
              subtitle="What was purchased and what it cost"
            />
          </Card.Header>
          <Card.Body>
            <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
              <Box gridColumn={{ sm: "1 / -1" }}>
                <CustomInput
                  label="Item Name"
                  required
                  name="name"
                  value={formik.values.name}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="e.g. Brake pads"
                  maxLength={MAX_LENGTH.itemName}
                  error={
                    formik.touched.name && formik.errors.name
                      ? formik.errors.name
                      : undefined
                  }
                />
              </Box>
              <Box gridColumn={{ sm: "1 / -1" }}>
                <CustomTextArea
                  label="Description (optional)"
                  name="description"
                  value={formik.values.description}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="e.g. Front ceramic brake pad set"
                  rows={2}
                  maxLength={MAX_LENGTH.description}
                  error={
                    formik.touched.description && formik.errors.description
                      ? formik.errors.description
                      : undefined
                  }
                />
              </Box>
              <CustomNumberInput
                label="Quantity"
                required
                precision={2}
                min={0}
                allowNegative={false}
                placeholder="1"
                name="quantity"
                value={formik.values.quantity}
                onValueChange={handleQuantityChange}
                onBlur={formik.handleBlur}
                error={
                  formik.touched.quantity && formik.errors.quantity
                    ? formik.errors.quantity
                    : undefined
                }
              />
              <CustomNumberInput
                label="Unit Cost (₦)"
                required
                precision={2}
                min={0}
                allowNegative={false}
                placeholder="0.00"
                name="unitCost"
                value={formik.values.unitCost}
                onValueChange={handleUnitCostChange}
                onBlur={formik.handleBlur}
                error={
                  formik.touched.unitCost && formik.errors.unitCost
                    ? formik.errors.unitCost
                    : undefined
                }
              />
              <CustomNumberInput
                label="Total Amount (₦)"
                precision={2}
                disabled
                placeholder="0.00"
                name="amount"
                value={formik.values.amount}
                helperText={
                  vatRegistered && vat.taxId
                    ? vat.priceIncludesVat
                      ? "Quantity × unit cost, VAT included"
                      : "Quantity × unit cost, before VAT"
                    : "Auto-calculated (quantity × unit cost)"
                }
                error={
                  formik.touched.amount && formik.errors.amount
                    ? formik.errors.amount
                    : undefined
                }
              />
              <ExpenseVatField
                value={vat}
                onChange={setVat}
                amount={Number(formik.values.amount) || 0}
              />
              <CustomInput
                label="Expense Date"
                type="date"
                // Money is dated when it happened (the API refuses later days).
                max={todayIso()}
                required
                name="date"
                value={formik.values.date}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={
                  formik.touched.date && formik.errors.date
                    ? formik.errors.date
                    : undefined
                }
              />
              <ExpenseCategorySelect
                value={formik.values.categoryId}
                onChange={(id) => formik.setFieldValue("categoryId", id)}
                keepId={expense?.categoryId}
                fallbackKey={CATEGORY_KEY.PARTS}
                allowCreate
              />
              <CustomInput
                label="Vendor / Supplier"
                name="vendorName"
                value={formik.values.vendorName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="e.g. AutoParts Ltd"
                maxLength={MAX_LENGTH.itemName}
                error={
                  formik.touched.vendorName && formik.errors.vendorName
                    ? formik.errors.vendorName
                    : undefined
                }
              />
              <CustomSelect
                label="How It Was Paid"
                placeholder="Select payment mode..."
                options={PAYMENT_MODE_OPTIONS}
                value={
                  formik.values.paymentMode
                    ? [formik.values.paymentMode]
                    : undefined
                }
                onChange={(opt: { value: string[] }) =>
                  handlePaymentModeChange(opt?.value?.[0] ?? "")
                }
              />
              <AccountSelect
                label="Paid From"
                includeCash
                isCash={formik.values.paymentMode === PaymentModeDto.CASH}
                value={formik.values.paidThroughAccountId}
                onChange={(id) => {
                  accountPickedRef.current = true;
                  formik.setFieldValue("paidThroughAccountId", id);
                }}
              />
            </Grid>
          </Card.Body>
        </Card.Root>

        {/* Section 2: Invoice & Job Card */}
        <Card.Root borderWidth="1px" borderColor="gray.75" shadow="none">
          <Card.Header pb="0">
            <SectionHeader
              num={2}
              title="Invoice & Job Card"
              subtitle="Linking makes this expense count against the invoice's margin and the job's profit"
            />
          </Card.Header>
          <Card.Body>
            <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
              <Box>
                <SearchCombobox
                  label="Spent for Invoice (optional)"
                  placeholder="Search invoice #..."
                  options={invoiceOptions}
                  value={formik.values.invoiceId || undefined}
                  onChange={(value) => {
                    formik.setFieldValue("invoiceId", value);
                    formik.setFieldValue("invoiceLineItemIds", []);
                  }}
                  onSearchChange={setInvoiceSearch}
                  searchDebounceMs={400}
                  serverSearch
                  isLoading={invoicesQuery.isFetching}
                />
                {formik.values.invoiceId && (
                  <Button
                    size="xs"
                    variant="ghost"
                    px="1"
                    mt="1"
                    color="gray.400"
                    onClick={() => {
                      formik.setFieldValue("invoiceId", "");
                      formik.setFieldValue("invoiceLineItemIds", []);
                    }}
                  >
                    Unlink invoice
                  </Button>
                )}
              </Box>
              <CustomSelect
                label="Invoice Items (optional)"
                placeholder={
                  formik.values.invoiceId
                    ? "Select items..."
                    : "Choose an invoice first"
                }
                multiple
                disabled={!formik.values.invoiceId}
                helperText={
                  formik.values.invoiceLineItemIds.length > 1
                    ? "Bought together for one price: the amount covers all of them"
                    : formik.values.invoiceId
                      ? "Pick several if they were bought together for one price"
                      : undefined
                }
                options={lineItemOptions}
                value={formik.values.invoiceLineItemIds}
                // Multiple mode hands over the values themselves.
                onChange={(ids: string[] | undefined) =>
                  handleLinesChange(ids ?? [])
                }
              />
              <Box gridColumn={{ sm: "1 / -1" }}>
                <CustomSelect
                  label="Link to Job Card (optional)"
                  placeholder="Select job card..."
                  options={jobCardOptions}
                  loading={jobCardsLoading}
                  // With an invoice, the expense takes the invoice's job card.
                  disabled={Boolean(formik.values.invoiceId)}
                  helperText={
                    formik.values.invoiceId
                      ? "Follows the invoice's job card"
                      : undefined
                  }
                  value={(() => {
                    const jobCardId = formik.values.invoiceId
                      ? linkedInvoice?.jobCardId
                      : formik.values.jobCardId;
                    return jobCardId ? [jobCardId] : undefined;
                  })()}
                  onChange={(opt: { value: string[] }) =>
                    formik.setFieldValue("jobCardId", opt?.value?.[0] ?? "")
                  }
                />
              </Box>
            </Grid>
          </Card.Body>
        </Card.Root>

        {/* Section 3: Receipt & Notes */}
        <Card.Root borderWidth="1px" borderColor="gray.75" shadow="none">
          <Card.Header pb="0">
            <SectionHeader
              num={3}
              title="Receipt & Notes"
              subtitle="Optional supporting details"
            />
          </Card.Header>
          <Card.Body>
            <Stack gap="4">
              <CustomFileInput
                label="Receipt"
                helperText={
                  isEdit && expense?.fileUrl && !receiptFile
                    ? "Choosing a new file replaces the current receipt"
                    : "Images or PDFs, up to 10MB"
                }
                inputProps={{
                  accept: "image/*,application/pdf",
                  onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                    setReceiptFile(e.target.files?.[0] ?? null),
                }}
              />
              {isEdit && expense?.fileUrl && (
                <Text textStyle="small-regular" color="gray.300">
                  Current receipt:{" "}
                  <Link
                    href={expense.fileUrl}
                    target="_blank"
                    color="primary.300"
                  >
                    {expense.fileName ?? "View file"}
                  </Link>
                </Text>
              )}
              <CustomTextArea
                label="Notes"
                name="notes"
                value={formik.values.notes}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Anything else worth noting"
                rows={3}
                maxLength={MAX_LENGTH.notes}
                error={
                  formik.touched.notes && formik.errors.notes
                    ? formik.errors.notes
                    : undefined
                }
              />
            </Stack>
          </Card.Body>
        </Card.Root>

        <Flex justify="flex-end" gap="3">
          <Button variant="outline" onClick={onCancel} disabled={isBusy}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={isBusy}
            loadingText={isUploading ? "Uploading receipt..." : "Saving..."}
          >
            {isEdit ? "Save Changes" : "Add Expense"}
          </Button>
        </Flex>
      </Stack>
    </form>
  );
}
