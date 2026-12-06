import { useEffect, useMemo, useState } from "react";
import { Box, Grid, Text } from "@chakra-ui/react";
import { CustomInput } from "@/components/input/CustomInput";
import { CustomNumberInput } from "@/components/input/CustomNumberInput";
import { CustomSelect } from "@/components/input/CustomSelect";
import { SearchCombobox } from "@/components/input/SearchCombobox";
import { ExpenseCategorySelect } from "@/features/expense-categories/components";
import {
  useGetAllInvoicesQuery,
  useGetInvoiceByIdQuery,
} from "@/features/invoices/api/query";
import { useGetJobCardsQuery } from "@/features/job-cards/api/query";
import { useGetTechniciansQuery } from "@/features/technicians/api/query";
import { usePermissions } from "@/hooks/usePermissions";
import type {
  CreateStockIssuePayload,
  StockItem,
} from "@/shared/interface/inventory";
import type { IInvoiceResponse } from "@/shared/interface/invoice";
import { todayIso } from "@/utils/date-of-birth";
import { MAX_LENGTH, TOO_LONG } from "@/shared/constants/input-limits";
import { useCreateStockIssueMutation } from "../api/query";
import { formatQty, technicianName } from "../utils/stock";
import { ChoiceRow, StockModal } from "./StockModal";
import { StockItemSelect, type ChosenItem } from "./StockItemSelect";

type Place = "JOB" | "INVOICE" | "SHOP";

const PLACES: ReadonlyArray<{ value: Place; label: string }> = [
  { value: "JOB", label: "A job card" },
  { value: "INVOICE", label: "An invoice" },
  { value: "SHOP", label: "The workshop's own use" },
];

/** Stands for "the invoice, no particular item" in the line picker. */
const WHOLE_INVOICE = "__invoice__";
const NOBODY = "__nobody__";

/**
 * Takes parts off the shelf. The cost is the item's average on that day,
 * worked out by the API, and counts against the job, the invoice line, or
 * the workshop's overheads.
 */
export function IssueStockModal({
  open,
  onClose,
  item,
  jobCardId: fixedJobCardId,
  invoiceId: fixedInvoiceId,
}: {
  open: boolean;
  onClose: () => void;
  /** Fixed item (from its page). */
  item?: StockItem | null;
  /** From a job card's page: the parts go to that job. */
  jobCardId?: string;
  /** From an invoice: the parts go to that invoice. */
  invoiceId?: string;
}) {
  const { has } = usePermissions();
  const fixedPlace: Place | undefined = fixedInvoiceId
    ? "INVOICE"
    : fixedJobCardId
      ? "JOB"
      : undefined;

  const [itemId, setItemId] = useState("");
  const [picked, setPicked] = useState<ChosenItem | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [date, setDate] = useState(todayIso());
  const [place, setPlace] = useState<Place>("JOB");
  const [jobCardId, setJobCardId] = useState("");
  const [invoiceId, setInvoiceId] = useState("");
  const [lineId, setLineId] = useState(WHOLE_INVOICE);
  const [categoryId, setCategoryId] = useState("");
  const [technicianId, setTechnicianId] = useState("");
  const [note, setNote] = useState("");
  const [jobSearch, setJobSearch] = useState("");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { mutateAsync, isPending } = useCreateStockIssueMutation();

  useEffect(() => {
    if (!open) return;
    setItemId(item?.id ?? "");
    setPicked(item ?? null);
    setQuantity("1");
    setDate(todayIso());
    setPlace(fixedPlace ?? "JOB");
    setJobCardId(fixedJobCardId ?? "");
    setInvoiceId(fixedInvoiceId ?? "");
    setLineId(WHOLE_INVOICE);
    setCategoryId("");
    setTechnicianId("");
    setNote("");
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item, fixedJobCardId, fixedInvoiceId]);

  const jobCards = useGetJobCardsQuery(
    { limit: 20, ...(jobSearch ? { search: jobSearch } : {}) },
    { enabled: open && place === "JOB" && !fixedJobCardId },
  );
  const jobOptions = useMemo(
    () =>
      (jobCards.data?.data ?? []).map((j) => ({
        value: j.id,
        label: j.jobNumber,
        subLabel: j.customerName ?? undefined,
      })),
    [jobCards.data?.data],
  );

  const invoices = useGetAllInvoicesQuery(
    { page: 1, limit: 20, ...(invoiceSearch ? { search: invoiceSearch } : {}) },
    { enabled: open && place === "INVOICE" && !fixedInvoiceId },
  );
  const invoiceOptions = useMemo(
    () =>
      ((invoices.data?.data ?? []) as unknown as IInvoiceResponse[]).map(
        (inv) => ({
          value: inv.id,
          label: inv.invoiceNumber,
          subLabel: inv.customerName || inv.client?.displayName || undefined,
        }),
      ),
    [invoices.data?.data],
  );
  const { data: invoiceData } = useGetInvoiceByIdQuery(
    place === "INVOICE" ? invoiceId : "",
  );
  const invoice = invoiceData?.data;
  const lineOptions = useMemo(
    () => [
      { value: WHOLE_INVOICE, label: "No particular item (other costs)" },
      ...(invoice?.lineItems ?? []).map((l) => ({
        value: l.id,
        label: l.name,
      })),
    ],
    [invoice?.lineItems],
  );

  // Picking the item a line sells is the usual case: offer it first.
  useEffect(() => {
    if (place !== "INVOICE" || lineId !== WHOLE_INVOICE || !invoice) return;
    const match = invoice.lineItems?.find(
      (l) => l.itemId && l.itemId === itemId,
    );
    if (match) setLineId(match.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoice?.id, itemId, place]);

  const { data: techData } = useGetTechniciansQuery(
    { limit: 100 },
    { enabled: open },
  );
  const technicianOptions = [
    { value: NOBODY, label: "Nobody in particular" },
    ...(techData?.data ?? []).map((t) => ({
      value: t.id,
      label: technicianName(t),
    })),
  ];

  const save = async () => {
    const next: Record<string, string> = {};
    if (!itemId) next.itemId = "Choose the item";
    if (!(Number(quantity) > 0)) next.quantity = "Enter how many";
    if (place === "JOB" && !jobCardId) next.place = "Choose the job card";
    if (place === "INVOICE" && !invoiceId) next.place = "Choose the invoice";
    if (note.trim().length > MAX_LENGTH.reason) {
      next.note = TOO_LONG({ max: MAX_LENGTH.reason });
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    const payload: CreateStockIssuePayload = {
      itemId,
      quantity: Number(quantity),
      date,
      ...(technicianId && technicianId !== NOBODY ? { technicianId } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    if (place === "JOB") payload.jobCardId = jobCardId;
    if (place === "INVOICE") {
      if (lineId !== WHOLE_INVOICE) payload.invoiceLineItemId = lineId;
      else payload.invoiceId = invoiceId;
    }
    if (place === "SHOP") {
      payload.shopUse = true;
      if (categoryId) payload.categoryId = categoryId;
    }
    await mutateAsync(payload);
    onClose();
  };

  return (
    <StockModal
      open={open}
      onClose={onClose}
      title="Take parts off the shelf"
      subtitle="The cost is what this item cost you on average, and it counts as soon as it's saved."
      submitLabel="Save"
      isSubmitting={isPending}
      onSubmit={save}
      maxW="560px"
    >
      {item ? (
        <Text fontSize="14px" color="gray.500">
          <Text as="span" fontWeight="600">
            {item.name}
          </Text>{" "}
          · {formatQty(item.quantityOnHand)} on the shelf
        </Text>
      ) : (
        <StockItemSelect
          value={itemId}
          selected={picked}
          onChange={(id, chosen) => {
            setItemId(id);
            setPicked(chosen ?? null);
          }}
          error={errors.itemId}
        />
      )}

      <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
        <CustomNumberInput
          label="How many"
          required
          precision={3}
          min={0}
          allowNegative={false}
          value={quantity}
          onValueChange={(raw: string) => setQuantity(raw)}
          error={errors.quantity}
        />
        <CustomInput
          label="Date"
          type="date"
          required
          max={todayIso()}
          value={date}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setDate(e.target.value)
          }
        />
      </Grid>

      {!fixedPlace && (
        <ChoiceRow
          label="Used on"
          options={PLACES}
          value={place}
          onChange={(p) => {
            setPlace(p);
            setErrors((e) => ({ ...e, place: "" }));
          }}
        />
      )}

      {place === "JOB" && !fixedJobCardId && (
        <SearchCombobox
          label="Job card"
          required
          placeholder="Search job card #..."
          options={jobOptions}
          value={jobCardId || undefined}
          onChange={(id) => setJobCardId(id)}
          onSearchChange={setJobSearch}
          searchDebounceMs={300}
          serverSearch
          isLoading={jobCards.isFetching}
          error={errors.place || undefined}
        />
      )}

      {place === "INVOICE" && (
        <>
          {!fixedInvoiceId && (
            <SearchCombobox
              label="Invoice"
              required
              placeholder="Search invoice #..."
              options={invoiceOptions}
              value={invoiceId || undefined}
              onChange={(id) => {
                setInvoiceId(id);
                setLineId(WHOLE_INVOICE);
              }}
              onSearchChange={setInvoiceSearch}
              searchDebounceMs={300}
              serverSearch
              isLoading={invoices.isFetching}
              error={errors.place || undefined}
            />
          )}
          <CustomSelect
            label="For which item on the invoice"
            options={lineOptions}
            disabled={!invoiceId}
            value={[lineId]}
            onChange={(opt: { value: string[] }) =>
              setLineId(opt?.value?.[0] ?? WHOLE_INVOICE)
            }
            helperText="Its cost counts against that item's margin. The invoice's job card gets it too."
          />
        </>
      )}

      {place === "SHOP" && (
        <Box>
          {has("read:expenses") ? (
            <ExpenseCategorySelect
              label="Filed under"
              value={categoryId}
              onChange={(id) => setCategoryId(id)}
            />
          ) : null}
          <Text fontSize="12px" color="gray.300" mt="1">
            Rags, grease, cleaning: counted as an overhead
            {has("read:expenses") ? "" : " under Consumables"}.
          </Text>
        </Box>
      )}

      <CustomSelect
        label="Taken by (optional)"
        options={technicianOptions}
        value={technicianId ? [technicianId] : undefined}
        placeholder="Nobody in particular"
        onChange={(opt: { value: string[] }) =>
          setTechnicianId(opt?.value?.[0] ?? "")
        }
      />
      <CustomInput
        label="Note (optional)"
        value={note}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setNote(e.target.value)
        }
        maxLength={MAX_LENGTH.reason}
        error={errors.note}
      />
    </StockModal>
  );
}
