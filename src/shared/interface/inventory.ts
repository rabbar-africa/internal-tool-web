import type { IAccountRef } from "@/shared/interface/settings";
import type { ExpenseTax } from "@/shared/interface/expense";
import type { PaymentModeDto } from "@/shared/interface/payment";

/**
 * Stock on the shelf, costed when used (backend docs/frontend-inventory.md).
 * Buying stock is money out but not a cost; the cost counts when a part is
 * issued, at the item's weighted average. Every figure comes from the API:
 * the web app never does stock arithmetic.
 */

/** What stock screens show of an item. */
export interface StockItemRef {
  id: string;
  name: string;
  partNumber: string | null;
  unit: string | null;
}

/** A tracked item, as `GET /stock/items` lists it. */
export interface StockItem extends StockItemRef {
  rate: number;
  purchaseRate: number;
  quantityOnHand: number;
  averageCost: number;
  reorderLevel: number | null;
  status: string;
  trackInventory: boolean;
  /** quantityOnHand × averageCost. */
  value: number;
  /** At or below the reorder level. */
  lowStock: boolean;
}

export interface StockItemsMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  /** Every tracked item, whatever the filters: the shelf's worth. */
  stockValue: number;
}

export interface StockItemsFilter {
  search?: string;
  lowStock?: "true";
  page?: number;
  limit?: number;
}

export type StockMovementType =
  | "OPENING"
  | "PURCHASE"
  | "ISSUE"
  | "RETURN"
  | "ADJUSTMENT";

export interface StockMovement {
  id: string;
  type: StockMovementType;
  /** YYYY-MM-DD. */
  date: string;
  /** + in, − out. */
  quantity: number;
  unitCost: number;
  value: number;
  quantityAfter: number;
  averageAfter: number;
  purchase: { id: string; purchaseNumber: string } | null;
  issue: {
    id: string;
    jobCard: { id: string; jobNumber: string } | null;
    invoice: { id: string; invoiceNumber: string } | null;
    invoiceLineItem: { id: string; name: string } | null;
    expenseCategory: { id: string; name: string } | null;
    technician: TechnicianRef | null;
  } | null;
  /** The issue a return brought parts back from. */
  returnOf: string | null;
  adjustment: { id: string; adjustmentNumber: string; reason: string } | null;
  note: string | null;
}

export interface StockLedger {
  item: StockItem;
  period: { from: string | null; to: string | null };
  /** With `from`: the stock before it. */
  broughtForward: {
    quantity: number;
    averageCost: number;
    value: number;
  } | null;
  movements: StockMovement[];
}

export interface SetTrackingPayload {
  trackInventory: boolean;
  /** `null` clears it. */
  reorderLevel?: number | null;
  partNumber?: string | null;
}

/** A catalog item tracked becomes the business's own copy: this is that copy. */
export interface SetTrackingResponse extends StockItem {
  copiedFrom: string | null;
}

export interface SetOpeningStockPayload {
  date?: string;
  /** A quantity of 0 removes that item's opening stock. */
  lines: Array<{ itemId: string; quantity: number; unitCost: number }>;
}

// ─── Purchases ────────────────────────────────────────────────────────────

export interface StockPurchaseLine {
  id: string;
  itemId: string;
  item: StockItemRef;
  quantity: number;
  /** As typed, VAT inside. */
  unitCost: number;
  /** What the line cost, VAT inside. */
  amount: number;
  /** What went into stock: the amount less its share of claimable VAT. */
  costAmount: number;
  lineOrder: number;
}

export interface StockPurchase {
  id: string;
  purchaseNumber: string;
  date: string;
  vendorName: string | null;
  paymentMode: PaymentModeDto | null;
  paidThroughAccountId: string | null;
  paidThroughAccount: IAccountRef | null;
  /** What was paid, VAT inside. */
  amount: number;
  currencyCode: string;
  taxId: string | null;
  taxName: string | null;
  taxPercent: number;
  taxAmount: number;
  vatClaimable: boolean;
  inputVat: number;
  tax: ExpenseTax | null;
  /** What went into stock: paid less claimable VAT. */
  stockValue: number;
  notes: string | null;
  fileUrl: string | null;
  fileName: string | null;
  fileType: string | null;
  fileSize: number | null;
  lines: StockPurchaseLine[];
  createdAt: string;
  updatedAt: string;
}

export interface StockPurchasesMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  totalAmount: number;
  totalInputVat: number;
}

export interface StockPurchasesFilter {
  search?: string;
  from?: string;
  to?: string;
  itemId?: string;
  paidThroughAccountId?: string;
  page?: number;
  limit?: number;
}

export interface StockPurchaseLinePayload {
  itemId: string;
  quantity: number;
  /** One unit, VAT inside. */
  unitCost?: number;
  /** The line's total, VAT inside. */
  amount?: number;
}

export interface CreateStockPurchasePayload {
  date: string;
  vendorName?: string | null;
  paymentMode?: PaymentModeDto;
  /** Left out: cash → the Cash account, else the primary. */
  paidThroughAccountId?: string | null;
  taxId?: string | null;
  taxAmount?: number | null;
  vatClaimable?: boolean;
  notes?: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  fileType?: string | null;
  fileSize?: number | null;
  lines: StockPurchaseLinePayload[];
}

/** Sending `lines` replaces them all. */
export type UpdateStockPurchasePayload = Partial<CreateStockPurchasePayload>;

// ─── Issues and returns ───────────────────────────────────────────────────

export interface TechnicianRef {
  id: string;
  firstName: string;
  lastName: string | null;
}

export type StockIssueDestination = "INVOICE" | "JOB" | "SHOP";

export interface StockReturn {
  id: string;
  date: string;
  quantity: number;
  unitCost: number;
  amount: number;
  note: string | null;
  createdAt: string;
}

export interface StockIssue {
  id: string;
  itemId: string;
  item: StockItemRef;
  date: string;
  quantity: number;
  unitCost: number;
  amount: number;
  destination: StockIssueDestination;
  jobCardId: string | null;
  jobCard: { id: string; jobNumber: string } | null;
  invoiceId: string | null;
  invoice: { id: string; invoiceNumber: string } | null;
  invoiceLineItemId: string | null;
  invoiceLineItem: { id: string; name: string } | null;
  categoryId: string | null;
  expenseCategory: { id: string; name: string; key: string | null } | null;
  technicianId: string | null;
  technician: TechnicianRef | null;
  note: string | null;
  returns: StockReturn[];
  returnedQuantity: number;
  /** Issued less returned: what was actually used, and its cost. */
  netQuantity: number;
  netAmount: number;
  createdAt: string;
}

export interface StockIssuesMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  pageNetAmount: number;
}

export interface StockIssuesFilter {
  itemId?: string;
  jobCardId?: string;
  invoiceId?: string;
  technicianId?: string;
  shopUse?: "true";
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

/** Exactly one place: a line, an invoice, a job card, or shop use. */
export interface CreateStockIssuePayload {
  itemId: string;
  quantity: number;
  date: string;
  invoiceLineItemId?: string;
  invoiceId?: string;
  jobCardId?: string;
  shopUse?: boolean;
  categoryId?: string;
  technicianId?: string;
  note?: string;
}

export interface UpdateStockIssuePayload {
  /** `null` takes it off the invoice; it stays on the job. */
  invoiceLineItemId?: string | null;
  /** Only for an issue on no invoice. */
  jobCardId?: string;
  technicianId?: string | null;
  note?: string | null;
  quantity?: number;
  date?: string;
}

export interface CreateStockReturnPayload {
  quantity: number;
  date: string;
  note?: string;
}

// ─── Stock counts ─────────────────────────────────────────────────────────

export interface StockAdjustmentLine {
  id: string;
  itemId: string;
  item: StockItemRef;
  /** What the books said at the end of the count's day. */
  quantityBefore: number;
  countedQuantity: number;
  /** Counted − before. */
  quantityChange: number;
  unitCost: number;
  /** Signed: negative is written off. */
  amount: number;
}

export interface StockAdjustment {
  id: string;
  adjustmentNumber: string;
  date: string;
  reason: string;
  notes: string | null;
  lines: StockAdjustmentLine[];
  /** Found short, at cost (positive). */
  writtenOff: number;
  /** Found over, at cost. */
  foundOver: number;
  createdAt: string;
}

export interface StockAdjustmentsFilter {
  from?: string;
  to?: string;
  itemId?: string;
  page?: number;
  limit?: number;
}

export interface CreateStockAdjustmentPayload {
  date: string;
  reason: string;
  notes?: string;
  lines: Array<{ itemId: string; countedQuantity: number }>;
}

// ─── Elsewhere ────────────────────────────────────────────────────────────

/** A part from stock as the job card and invoice costs list it. */
export interface PartFromStock {
  id: string;
  itemId?: string;
  item?: StockItemRef | null;
  date: string;
  quantity: number;
  netQuantity: number;
  unitCost?: number;
  netAmount: number;
  invoiceLineItemId?: string | null;
  invoice?: { id: string; invoiceNumber: string } | null;
  technician?: TechnicianRef | null;
}
