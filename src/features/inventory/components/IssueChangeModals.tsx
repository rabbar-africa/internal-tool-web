import { useEffect, useMemo, useState } from "react";
import { Grid, Text } from "@chakra-ui/react";
import { CustomInput } from "@/components/input/CustomInput";
import { CustomNumberInput } from "@/components/input/CustomNumberInput";
import { CustomSelect } from "@/components/input/CustomSelect";
import { useGetInvoiceByIdQuery } from "@/features/invoices/api/query";
import { useGetTechniciansQuery } from "@/features/technicians/api/query";
import { useFormatMoney } from "@/hooks/useFormatMoney";
import type {
  StockIssue,
  UpdateStockIssuePayload,
} from "@/shared/interface/inventory";
import { todayIso } from "@/utils/date-of-birth";
import { MAX_LENGTH, TOO_LONG } from "@/shared/constants/input-limits";
import {
  useCreateStockReturnMutation,
  useUpdateStockIssueMutation,
} from "../api/query";
import { formatQty, issuePlace, technicianName } from "../utils/stock";
import { StockModal } from "./StockModal";

const NO_LINE = "__none__";
const NOBODY = "__nobody__";

/**
 * Parts that came back unused: back on the shelf at the cost they went out
 * at. Never more than was taken less what's already back.
 */
export function ReturnStockModal({
  issue,
  onClose,
}: {
  issue: StockIssue | null;
  onClose: () => void;
}) {
  const { formatMoney } = useFormatMoney();
  const [quantity, setQuantity] = useState("");
  const [date, setDate] = useState(todayIso());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const { mutateAsync, isPending } = useCreateStockReturnMutation();

  useEffect(() => {
    if (!issue) return;
    setQuantity(String(issue.netQuantity));
    setDate(todayIso());
    setNote("");
    setError(undefined);
  }, [issue]);

  if (!issue) return null;
  const left = issue.netQuantity;
  const noteError =
    note.trim().length > MAX_LENGTH.reason
      ? TOO_LONG({ max: MAX_LENGTH.reason })
      : undefined;

  const save = async () => {
    if (noteError) return;
    const n = Number(quantity);
    if (!(n > 0)) return setError("Enter how many came back");
    if (n > left) return setError(`At most ${formatQty(left)} can come back`);
    await mutateAsync({
      issueId: issue.id,
      payload: {
        quantity: n,
        date,
        ...(note.trim() ? { note: note.trim() } : {}),
      },
    });
    onClose();
  };

  return (
    <StockModal
      open
      onClose={onClose}
      title={`Return ${issue.item.name} to the shelf`}
      subtitle={`${formatQty(left)} still out on ${issuePlace(issue)}, at ${formatMoney(issue.unitCost)} each. A return comes back at that cost.`}
      submitLabel="Return"
      isSubmitting={isPending}
      onSubmit={save}
    >
      <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
        <CustomNumberInput
          label="How many came back"
          required
          precision={3}
          min={0}
          max={left}
          allowNegative={false}
          value={quantity}
          onValueChange={(raw: string) => setQuantity(raw)}
          error={error}
        />
        <CustomInput
          label="Date"
          type="date"
          required
          min={issue.date.slice(0, 10)}
          max={todayIso()}
          value={date}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setDate(e.target.value)
          }
        />
      </Grid>
      <CustomInput
        label="Note (optional)"
        value={note}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setNote(e.target.value)
        }
        placeholder="e.g. Wrong size"
        maxLength={MAX_LENGTH.reason}
        error={noteError}
      />
    </StockModal>
  );
}

/**
 * Fixes a part taken off the shelf: there's no delete, so a mistake is fixed
 * here (or the parts returned). On an invoice, it can move to another item
 * of that invoice.
 */
export function EditIssueModal({
  issue,
  onClose,
}: {
  issue: StockIssue | null;
  onClose: () => void;
}) {
  const [quantity, setQuantity] = useState("");
  const [date, setDate] = useState("");
  const [lineId, setLineId] = useState(NO_LINE);
  const [technicianId, setTechnicianId] = useState(NOBODY);
  const [note, setNote] = useState("");
  const { mutateAsync, isPending } = useUpdateStockIssueMutation();

  useEffect(() => {
    if (!issue) return;
    setQuantity(String(issue.quantity));
    setDate(issue.date.slice(0, 10));
    setLineId(issue.invoiceLineItemId ?? NO_LINE);
    setTechnicianId(issue.technicianId ?? NOBODY);
    setNote(issue.note ?? "");
  }, [issue]);

  const { data: invoiceData } = useGetInvoiceByIdQuery(issue?.invoiceId ?? "");
  const lineOptions = useMemo(
    () => [
      { value: NO_LINE, label: "No particular item (other costs)" },
      ...(invoiceData?.data?.lineItems ?? []).map((l) => ({
        value: l.id,
        label: l.name,
      })),
    ],
    [invoiceData?.data?.lineItems],
  );
  const { data: techData } = useGetTechniciansQuery(
    { limit: 100 },
    { enabled: Boolean(issue) },
  );
  const technicianOptions = [
    { value: NOBODY, label: "Nobody in particular" },
    ...(techData?.data ?? []).map((t) => ({
      value: t.id,
      label: technicianName(t),
    })),
  ];

  if (!issue) return null;
  const noteError =
    note.trim().length > MAX_LENGTH.reason
      ? TOO_LONG({ max: MAX_LENGTH.reason })
      : undefined;

  const save = async () => {
    if (noteError) return;
    const payload: UpdateStockIssuePayload = {};
    const n = Number(quantity);
    if (n > 0 && n !== issue.quantity) payload.quantity = n;
    if (date && date !== issue.date.slice(0, 10)) payload.date = date;
    const line = lineId === NO_LINE ? null : lineId;
    if (issue.invoiceId && line !== (issue.invoiceLineItemId ?? null)) {
      payload.invoiceLineItemId = line;
    }
    const tech = technicianId === NOBODY ? null : technicianId;
    if (tech !== (issue.technicianId ?? null)) payload.technicianId = tech;
    const text = note.trim() || null;
    if (text !== (issue.note ?? null)) payload.note = text;
    if (Object.keys(payload).length) {
      await mutateAsync({ id: issue.id, payload });
    }
    onClose();
  };

  return (
    <StockModal
      open
      onClose={onClose}
      title={`Fix: ${issue.item.name}`}
      subtitle={`Used on ${issuePlace(issue)}. Changing the number or date re-costs it at that day's average.`}
      submitLabel="Save"
      isSubmitting={isPending}
      onSubmit={save}
    >
      <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
        <CustomNumberInput
          label="How many were taken"
          precision={3}
          min={0}
          allowNegative={false}
          value={quantity}
          onValueChange={(raw: string) => setQuantity(raw)}
          helperText={
            issue.returnedQuantity
              ? `${formatQty(issue.returnedQuantity)} came back since`
              : undefined
          }
        />
        <CustomInput
          label="Date"
          type="date"
          max={todayIso()}
          value={date}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setDate(e.target.value)
          }
        />
      </Grid>
      {issue.invoiceId && (
        <CustomSelect
          label={`Item on ${issue.invoice?.invoiceNumber ?? "the invoice"}`}
          options={lineOptions}
          value={[lineId]}
          onChange={(opt: { value: string[] }) =>
            setLineId(opt?.value?.[0] ?? NO_LINE)
          }
        />
      )}
      <CustomSelect
        label="Taken by"
        options={technicianOptions}
        value={[technicianId]}
        onChange={(opt: { value: string[] }) =>
          setTechnicianId(opt?.value?.[0] ?? NOBODY)
        }
      />
      <CustomInput
        label="Note"
        value={note}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setNote(e.target.value)
        }
        maxLength={MAX_LENGTH.reason}
        error={noteError}
      />
      {issue.destination === "SHOP" && (
        <Text fontSize="12px" color="gray.300">
          Shop use stays shop use. To put it on a job instead, return it and
          take it off the shelf again for the job.
        </Text>
      )}
    </StockModal>
  );
}
