import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Card,
  Flex,
  Grid,
  IconButton,
  Link,
  Stack,
  Text,
} from "@chakra-ui/react";
import { CustomFileInput } from "@/components/common/CustomFileInput";
import { CustomInput } from "@/components/input/CustomInput";
import { CustomNumberInput } from "@/components/input/CustomNumberInput";
import { CustomSelect } from "@/components/input/CustomSelect";
import { CustomTextArea } from "@/components/input/CustomTextArea";
import { TrashIcon } from "@/assets/custom/TrashIcon";
import {
  EMPTY_VAT,
  ExpenseVatField,
  useExpenseVat,
  vatError,
  vatInside,
  vatPayload,
  type VatValue,
} from "@/features/expenses/components/ExpenseVatField";
import { uploadFile } from "@/features/paperwork/api/service";
import {
  AccountSelect,
  accountFieldForSave,
} from "@/features/settings/components/account-details/AccountSelect";
import { useFormatMoney } from "@/hooks/useFormatMoney";
import { PAYMENT_MODE_OPTIONS } from "@/shared/interface/expense";
import type {
  CreateStockPurchasePayload,
  StockItem,
  StockPurchase,
} from "@/shared/interface/inventory";
import { PaymentModeDto } from "@/shared/interface/payment";
import { todayIso } from "@/utils/date-of-birth";
import { MAX_LENGTH, TOO_LONG } from "@/shared/constants/input-limits";
import { StockItemSelect, type ChosenItem } from "./StockItemSelect";

interface LineDraft {
  key: number;
  itemId: string;
  item: ChosenItem | null;
  quantity: string;
  unitCost: string;
  amount: string;
  /** What was typed: the price of one, or the line's total from the receipt. */
  by: "unit" | "total";
}

let nextKey = 1;
const blankLine = (item?: StockItem | null): LineDraft => ({
  key: nextKey++,
  itemId: item?.id ?? "",
  item: item ?? null,
  quantity: "1",
  unitCost: item?.purchaseRate ? String(item.purchaseRate) : "",
  amount: "",
  by: "unit",
});

const round2 = (n: number) => Math.round(n * 100) / 100;

/** The line's total: typed, or quantity × price of one. */
const lineTotal = (l: LineDraft) =>
  l.by === "total"
    ? Number(l.amount) || 0
    : round2((Number(l.quantity) || 0) * (Number(l.unitCost) || 0));

/** The VAT state of a purchase being edited: amounts always include it. */
function vatFromPurchase(p?: StockPurchase): VatValue {
  const base = { ...EMPTY_VAT, priceIncludesVat: true };
  if (!p?.tax) return base;
  const worked = vatInside(p.amount, p.tax.percent);
  return {
    ...base,
    taxId: p.tax.id ?? "",
    taxAmount: String(p.tax.amount),
    manual: Math.abs(worked - p.tax.amount) > 0.01,
    vatClaimable: p.tax.claimable,
  };
}

/**
 * A stock purchase: what was bought, from whom, paid from which account.
 * Amounts are what was paid, VAT inside, as the receipt reads. Stock goes in
 * at the cost less any VAT you can claim back.
 */
export function PurchaseForm({
  purchase,
  startItem,
  isSubmitting,
  onSubmit,
  onCancel,
}: {
  purchase?: StockPurchase;
  /** From an item's "Buy more": its first line. */
  startItem?: StockItem | null;
  isSubmitting: boolean;
  onSubmit: (payload: CreateStockPurchasePayload) => Promise<void>;
  onCancel: () => void;
}) {
  const isEdit = Boolean(purchase);
  const { formatMoney } = useFormatMoney();
  const { registered: vatRegistered, taxes } = useExpenseVat();

  const [date, setDate] = useState(purchase?.date.slice(0, 10) ?? todayIso());
  const [vendorName, setVendorName] = useState(purchase?.vendorName ?? "");
  const [paymentMode, setPaymentMode] = useState<PaymentModeDto | "">(
    purchase?.paymentMode ?? "",
  );
  const [accountId, setAccountId] = useState(
    purchase?.paidThroughAccountId ?? "",
  );
  const accountPicked = useRef(false);
  const [notes, setNotes] = useState(purchase?.notes ?? "");
  const [vat, setVat] = useState<VatValue>(() => vatFromPurchase(purchase));
  const [receipt, setReceipt] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [lines, setLines] = useState<LineDraft[]>(() =>
    purchase
      ? purchase.lines.map((l) => ({
          key: nextKey++,
          itemId: l.itemId,
          item: l.item,
          quantity: String(l.quantity),
          unitCost: String(l.unitCost),
          amount: String(l.amount),
          // Saved lines keep their total: it's what the receipt said.
          by: "total" as const,
        }))
      : [blankLine(startItem)],
  );

  // "Buy more" arrives with the item before its details have loaded.
  useEffect(() => {
    if (!startItem || isEdit) return;
    setLines((current) =>
      current.length === 1 && !current[0].itemId
        ? [blankLine(startItem)]
        : current,
    );
  }, [startItem, isEdit]);

  const total = useMemo(
    () => round2(lines.reduce((s, l) => s + lineTotal(l), 0)),
    [lines],
  );

  const setLine = (key: number, changes: Partial<LineDraft>) =>
    setLines((current) =>
      current.map((l) => (l.key === key ? { ...l, ...changes } : l)),
    );

  const handleMode = (mode: string) => {
    const wasCash = paymentMode === PaymentModeDto.CASH;
    const isCash = mode === PaymentModeDto.CASH;
    setPaymentMode(mode as PaymentModeDto);
    if (wasCash !== isCash && !accountPicked.current) setAccountId("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    lines.forEach((l, i) => {
      if (!l.itemId) next[`item${i}`] = "Choose the item";
      if (!(Number(l.quantity) > 0)) next[`qty${i}`] = "Enter how many";
      if (l.by === "unit" ? l.unitCost === "" : l.amount === "") {
        next[`cost${i}`] = "Enter the price";
      }
    });
    const seen = new Set<string>();
    lines.forEach((l, i) => {
      if (l.itemId && seen.has(l.itemId))
        next[`item${i}`] = "Already on another line";
      seen.add(l.itemId);
    });
    const vatProblem = vatRegistered ? vatError(vat, total) : undefined;
    if (vatProblem) next.vat = vatProblem;
    if (vendorName.trim().length > MAX_LENGTH.itemName) {
      next.vendorName = TOO_LONG({ max: MAX_LENGTH.itemName });
    }
    if (notes.trim().length > MAX_LENGTH.notes) {
      next.notes = TOO_LONG({ max: MAX_LENGTH.notes });
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    let file: Partial<CreateStockPurchasePayload> = {};
    if (receipt) {
      setUploading(true);
      try {
        const up = await uploadFile(receipt, "stock-purchases");
        file = {
          fileUrl: up.fileUrl,
          fileName: up.fileName,
          fileType: up.fileType,
          fileSize: up.fileSize,
        };
      } finally {
        setUploading(false);
      }
    }

    await onSubmit({
      date,
      vendorName: vendorName.trim() || (isEdit ? null : undefined),
      paymentMode: paymentMode || undefined,
      paidThroughAccountId: accountFieldForSave(
        accountId,
        purchase ? { original: purchase.paidThroughAccountId } : undefined,
      ),
      notes: notes.trim() || (isEdit ? null : undefined),
      ...vatPayload(vat, {
        registered: vatRegistered,
        original: purchase,
        price: total,
        taxes,
      }),
      lines: lines.map((l) =>
        l.by === "total"
          ? {
              itemId: l.itemId,
              quantity: Number(l.quantity),
              amount: Number(l.amount),
            }
          : {
              itemId: l.itemId,
              quantity: Number(l.quantity),
              unitCost: Number(l.unitCost),
            },
      ),
      ...file,
    });
  };

  const busy = isSubmitting || uploading;

  return (
    <form onSubmit={submit}>
      <Stack gap="5">
        <Card.Root borderWidth="1px" borderColor="gray.75" shadow="none">
          <Card.Body>
            <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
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
              <CustomInput
                label="Bought from"
                value={vendorName}
                placeholder="e.g. Ladipo Spares"
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setVendorName(e.target.value)
                }
                maxLength={MAX_LENGTH.itemName}
                error={errors.vendorName}
              />
              <CustomSelect
                label="How it was paid"
                placeholder="Select payment mode..."
                options={PAYMENT_MODE_OPTIONS}
                value={paymentMode ? [paymentMode] : undefined}
                onChange={(opt: { value: string[] }) =>
                  handleMode(opt?.value?.[0] ?? "")
                }
              />
              <AccountSelect
                label="Paid from"
                includeCash
                isCash={paymentMode === PaymentModeDto.CASH}
                value={accountId}
                onChange={(id) => {
                  accountPicked.current = true;
                  setAccountId(id);
                }}
              />
            </Grid>
          </Card.Body>
        </Card.Root>

        <Card.Root borderWidth="1px" borderColor="gray.75" shadow="none">
          <Card.Header pb="0">
            <Text fontWeight="600" color="gray.500" fontSize=".875rem">
              What was bought
            </Text>
            <Text textStyle="xs" color="gray.200">
              Prices as the receipt reads them, VAT included. Enter the price of
              one, or the line's total.
            </Text>
          </Card.Header>
          <Card.Body>
            <Stack gap="4">
              {lines.map((l, i) => (
                <Grid
                  key={l.key}
                  templateColumns={{
                    base: "1fr 1fr",
                    md: "minmax(0, 2.4fr) minmax(0, 0.8fr) minmax(0, 1fr) minmax(0, 1fr) auto",
                  }}
                  gap="3"
                  alignItems="flex-start"
                  pb="4"
                  borderBottomWidth={i < lines.length - 1 ? "1px" : "0"}
                  borderColor="gray.75"
                >
                  <Box gridColumn={{ base: "1 / -1", md: "auto" }}>
                    <StockItemSelect
                      value={l.itemId}
                      selected={l.item}
                      onChange={(id, item) =>
                        setLine(l.key, {
                          itemId: id,
                          item: item ?? null,
                          ...(l.by === "unit" &&
                          !l.unitCost &&
                          item?.purchaseRate
                            ? { unitCost: String(item.purchaseRate) }
                            : {}),
                        })
                      }
                      error={errors[`item${i}`]}
                    />
                  </Box>
                  <CustomNumberInput
                    label="How many"
                    required
                    precision={3}
                    min={0}
                    allowNegative={false}
                    value={l.quantity}
                    onValueChange={(raw: string) =>
                      setLine(l.key, { quantity: raw })
                    }
                    error={errors[`qty${i}`]}
                  />
                  <CustomNumberInput
                    label="Price of one (₦)"
                    precision={2}
                    min={0}
                    allowNegative={false}
                    value={
                      l.by === "unit"
                        ? l.unitCost
                        : Number(l.quantity) > 0 && l.amount !== ""
                          ? String(
                              round2(Number(l.amount) / Number(l.quantity)),
                            )
                          : ""
                    }
                    onValueChange={(raw: string) =>
                      setLine(l.key, { unitCost: raw, by: "unit" })
                    }
                    error={l.by === "unit" ? errors[`cost${i}`] : undefined}
                  />
                  <CustomNumberInput
                    label="Line total (₦)"
                    precision={2}
                    min={0}
                    allowNegative={false}
                    value={
                      l.by === "total"
                        ? l.amount
                        : lineTotal(l)
                          ? String(lineTotal(l))
                          : ""
                    }
                    onValueChange={(raw: string) =>
                      setLine(l.key, { amount: raw, by: "total" })
                    }
                    error={l.by === "total" ? errors[`cost${i}`] : undefined}
                  />
                  <Box pt={{ md: "7" }}>
                    <IconButton
                      aria-label="Remove line"
                      size="sm"
                      variant="ghost"
                      disabled={lines.length === 1}
                      onClick={() =>
                        setLines((current) =>
                          current.filter((x) => x.key !== l.key),
                        )
                      }
                    >
                      <TrashIcon />
                    </IconButton>
                  </Box>
                </Grid>
              ))}
              <Flex justify="space-between" align="center" wrap="wrap" gap="3">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={lines.length >= 100}
                  onClick={() =>
                    setLines((current) => [...current, blankLine()])
                  }
                >
                  Add another item
                </Button>
                <Text fontSize="15px" color="gray.500">
                  Total paid{" "}
                  <Text as="span" fontWeight="700">
                    {formatMoney(total)}
                  </Text>
                </Text>
              </Flex>
              {vatRegistered && (
                <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
                  <ExpenseVatField
                    value={vat}
                    onChange={setVat}
                    amount={total}
                    includedOnly
                  />
                </Grid>
              )}
              {errors.vat && (
                <Text fontSize="12px" color="red.500">
                  {errors.vat}
                </Text>
              )}
            </Stack>
          </Card.Body>
        </Card.Root>

        <Card.Root borderWidth="1px" borderColor="gray.75" shadow="none">
          <Card.Body>
            <Stack gap="4">
              <CustomFileInput
                label="Receipt"
                helperText={
                  isEdit && purchase?.fileUrl && !receipt
                    ? "Choosing a new file replaces the current receipt"
                    : "Images or PDFs, up to 10MB"
                }
                inputProps={{
                  accept: "image/*,application/pdf",
                  onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                    setReceipt(e.target.files?.[0] ?? null),
                }}
              />
              {isEdit && purchase?.fileUrl && (
                <Text textStyle="small-regular" color="gray.300">
                  Current receipt:{" "}
                  <Link
                    href={purchase.fileUrl}
                    target="_blank"
                    color="primary.300"
                  >
                    {purchase.fileName ?? "View file"}
                  </Link>
                </Text>
              )}
              <CustomTextArea
                label="Notes"
                value={notes}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  setNotes(e.target.value)
                }
                rows={2}
                maxLength={MAX_LENGTH.notes}
                error={errors.notes}
              />
            </Stack>
          </Card.Body>
        </Card.Root>

        <Flex justify="flex-end" gap="3">
          <Button variant="outline" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={busy}
            loadingText={uploading ? "Uploading receipt..." : "Saving..."}
          >
            {isEdit ? "Save Changes" : "Record Purchase"}
          </Button>
        </Flex>
      </Stack>
    </form>
  );
}
