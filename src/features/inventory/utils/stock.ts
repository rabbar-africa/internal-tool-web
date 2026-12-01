import moment from "moment";
import type {
  StockIssue,
  StockItemRef,
  StockMovement,
  StockMovementType,
  TechnicianRef,
} from "@/shared/interface/inventory";

/** "3", "2.5", "0.125": no trailing zeros, grouped. */
export const formatQty = (n: number | null | undefined) =>
  n == null
    ? "—"
    : Number(n).toLocaleString("en-NG", { maximumFractionDigits: 3 });

/** A quantity with the item's unit: "4 L", "12". */
export const qtyWithUnit = (n: number, unit?: string | null) =>
  unit && unit !== "each" ? `${formatQty(n)} ${unit}` : formatQty(n);

/** Stock days are `@db.Date`: read them as the day they name. */
export const formatDay = (date?: string | null) =>
  date ? moment(date.slice(0, 10), "YYYY-MM-DD").format("DD MMM YYYY") : "—";

/** The item, with its part number when it has one. */
export const itemLabel = (item?: StockItemRef | null) =>
  item
    ? item.partNumber
      ? `${item.name} · ${item.partNumber}`
      : item.name
    : "—";

export const technicianName = (
  t?: (Pick<TechnicianRef, "firstName"> & { lastName?: string | null }) | null,
) => (t ? [t.firstName, t.lastName].filter(Boolean).join(" ") : "");

export const MOVEMENT_LABELS: Record<StockMovementType, string> = {
  OPENING: "Opening stock",
  PURCHASE: "Bought",
  ISSUE: "Used",
  RETURN: "Returned",
  ADJUSTMENT: "Stock count",
};

/** Where an issue went, in words: "INV-0012 · Brake pads", "Shop use". */
export function issuePlace(
  issue: Pick<
    StockIssue,
    | "destination"
    | "invoice"
    | "invoiceLineItem"
    | "jobCard"
    | "expenseCategory"
  >,
): string {
  if (issue.destination === "SHOP") {
    return issue.expenseCategory
      ? `Shop use · ${issue.expenseCategory.name}`
      : "Shop use";
  }
  if (issue.destination === "INVOICE" && issue.invoice) {
    return issue.invoiceLineItem
      ? `${issue.invoice.invoiceNumber} · ${issue.invoiceLineItem.name}`
      : issue.invoice.invoiceNumber;
  }
  return issue.jobCard?.jobNumber ?? "Job card";
}

/** What a ledger row came from, in words. */
export function movementSource(m: StockMovement): string {
  if (m.purchase) return m.purchase.purchaseNumber;
  if (m.adjustment) return m.adjustment.adjustmentNumber;
  if (m.issue) {
    const i = m.issue;
    const place = i.expenseCategory
      ? `Shop use · ${i.expenseCategory.name}`
      : i.invoice
        ? i.invoiceLineItem
          ? `${i.invoice.invoiceNumber} · ${i.invoiceLineItem.name}`
          : i.invoice.invoiceNumber
        : (i.jobCard?.jobNumber ?? "Shop use");
    return m.type === "RETURN" ? `Back from ${place}` : place;
  }
  if (m.type === "RETURN") return "Not used, back on the shelf";
  return "";
}

/** A number typed in a form: "" stays empty, anything else a number. */
export const toNumber = (raw: string) =>
  raw.trim() === "" ? NaN : Number(raw);
