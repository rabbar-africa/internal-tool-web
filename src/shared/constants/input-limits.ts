/**
 * The most characters each kind of text field takes, in one place so the same
 * kind of field has the same limit on every form.
 *
 * The database stores text without a length limit; the API checks some fields
 * itself (class-validator `@MaxLength` in internal-tool-backend). Where it
 * does, the limit here must not be higher, or the form accepts text the API
 * then refuses. Those fields are marked "API".
 *
 * Use a limit twice on a field: on the input (`maxLength`, so typing stops
 * there) and in its Yup schema (`.max(limit, TOO_LONG)`, for pasted or
 * prefilled text). See .claude/rules/input-limits.md.
 */
export const MAX_LENGTH = {
  /** A person's first or last name. */
  personName: 50,
  /** A full or display name: customer, business, technician, bank, account. */
  name: 100,
  /** Short labels: categories (API: 60), taxes, templates, roles. */
  label: 60,
  /** An expense category's description (API: 200). */
  categoryDescription: 200,
  /** Items, services, line items, expenses, vendors (API: 200). */
  itemName: 200,
  /** Reminder titles, document types and other one-line headings. */
  title: 200,
  email: 254,
  /** Phone numbers, with country code and spaces (API: 30). */
  phone: 30,
  password: 128,
  /** A street address. */
  address: 200,
  /** City, state, country. */
  place: 60,
  postalCode: 20,
  /** Units of measure. */
  unit: 30,
  /** A currency's symbol: ₦, $, GH₵. */
  currencySymbol: 5,
  /**
   * A numbering series' prefix or suffix, e.g. "INV". Short, so prefix,
   * separator, digits and suffix stay within documentNumber.
   */
  seriesAffix: 10,
  /** Vehicle make, model, colour. */
  vehicleDetail: 50,
  /** Plate, VIN or chassis number. */
  vehicleNumber: 30,
  /** Part numbers (API: 80). */
  partNumber: 80,
  /** Invoice, credit note and other document numbers (API: 50). */
  documentNumber: 50,
  /** Stock purchase and adjustment numbers (API: 40). */
  stockNumber: 40,
  /** Payment, order and other references (API: 100). */
  reference: 100,
  taxId: 50,
  /** A company registration (RC) number. */
  registrationNumber: 30,
  /** A short reason or note on an action: write-off, return, fix (API: 500). */
  reason: 500,
  /** Reason for a stock count or adjustment (API: 200). */
  adjustmentReason: 200,
  /** Reason for erasing a customer's personal data (API: 300). */
  erasureReason: 300,
  /** Promo and discount codes (API: 32). */
  promoCode: 32,
  /** Search boxes. */
  search: 100,
  /** Descriptions: items, line items, findings, observations. */
  description: 1000,
  /** Notes kept on a record (API: 1000 on refunds, 2000 on recurring expenses). */
  notes: 1000,
  /** Customer notes and terms printed on documents (API: 5000). */
  documentNotes: 5000,
  /** A web address. */
  url: 2000,
  /** Default for a CustomInput that sets no limit. */
  singleLine: 255,
  /** Default for a CustomTextArea that sets no limit. */
  multiLine: 2000,
} as const;

/** Yup message for `.max()` on a string: `.max(MAX_LENGTH.name, TOO_LONG)`. */
export const TOO_LONG = ({ max }: { max: number }) =>
  `Keep it to ${max.toLocaleString()} characters`;
