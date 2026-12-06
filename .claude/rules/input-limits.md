---
paths:
  - "src/**/*.tsx"
  - "src/**/*.ts"
---

# Text field limits

Every text field has a maximum length. The limits live in one place,
`MAX_LENGTH` in `src/shared/constants/input-limits.ts`; never write a bare
number for a field's length.

## On every new or changed text field

1. **Pick the kind of field** from `MAX_LENGTH`. Use the same limit for the
   same kind of field on every form:
   - first or last name → `personName`
   - customer or business display name, technician, bank or account name →
     `name`
   - item, service, line item, expense or vendor name → `itemName`
   - category, tax, template or series name → `label`
   - email → `email`; phone → `phone`; password → `password`
   - address → `address`; city, state, country → `place`
   - invoice or credit note number → `documentNumber`; stock purchase or
     adjustment number → `stockNumber`; payment or other reference →
     `reference`
   - a short reason for an action → `reason`; for a stock count or
     adjustment → `adjustmentReason`; for erasing a customer →
     `erasureReason`
   - vehicle make, model, colour → `vehicleDetail`; plate or VIN →
     `vehicleNumber`; part number → `partNumber`; unit → `unit`
   - promo code → `promoCode`; search box → `search`; web address → `url`;
     tax ID → `taxId`; RC number → `registrationNumber`; one-line heading
     or title → `title`
   - postal code → `postalCode`; currency symbol → `currencySymbol`;
     numbering series prefix or suffix → `seriesAffix`; expense category
     description → `categoryDescription`
   - item, line or finding description → `description`
   - notes on a record → `notes`
   - notes and terms printed on a document → `documentNotes`

   If no kind fits, add one to `MAX_LENGTH` with a comment. Don't reuse a kind
   that only looks close.
2. **Set it on the input** so typing stops there:
   - `CustomInput` or `CustomTextArea`: `maxLength={MAX_LENGTH.x}`
   - a raw Chakra `Input` or `Textarea`: `maxLength={MAX_LENGTH.x}`
   - `SearchCombobox` that keeps typed text (a line item name), or
     `SelectOrTypeField`: `maxLength={MAX_LENGTH.x}`

   Both custom components have a default limit (`singleLine` 255,
   `multiLine` 2000) and show a "180/200" count near the limit. The default is
   a safety net, not a choice: set the field's own limit anyway.
3. **Set it in the schema** too, because pasted or prefilled text skips the
   input's limit:
   ```ts
   name: Yup.string().trim().required("…").max(MAX_LENGTH.itemName, TOO_LONG),
   ```
   A form without Yup checks the length in its own validation and shows the
   same `TOO_LONG` message.

## Must match the API

The API checks some fields itself (class-validator `@MaxLength` in
`internal-tool-backend/src/**/dto`). A limit here must never be higher than
the API's, or the form accepts text the API then refuses. When the API adds or
changes a `@MaxLength`, update `MAX_LENGTH` and mark the kind with "(API: n)".

## When to leave a field on the default

- A field that must match saved text exactly ("type the business name to
  confirm") keeps the default: saved data may be longer than today's limit.
- A rich-text editor (inspection notes) holds HTML; a character limit would
  count the markup. Limit its plain text if it ever needs one.
- A field whose saved value can be longer than its kind's limit makes the
  form unsavable until it is shortened. Show the schema error next to the
  field, never only in a summary, so the user can see what to fix.

## Not text

Number, money, date, and select fields don't take a `MAX_LENGTH`; they have
their own min and max checks. Fields with a fixed format keep their exact
length: an account number is 10 digits, an OTP 6.
