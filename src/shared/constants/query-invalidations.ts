import { customQueryKey as k } from "./query-keys";

/**
 * What a change to each kind of record makes out of date, in one place.
 *
 * Records here feed each other's numbers: an invoice's balance shows on its
 * payments, its job card, its customer and the dashboard. Each mutation lists
 * a group below in `meta.invalidatesQueryKeys` instead of picking keys by hand,
 * so one that misses a screen is fixed for every mutation at once.
 *
 * Keys are prefixes, so `[k.invoices.getById]` covers every invoice. Only
 * queries on screen refetch; the rest are just marked stale, so listing more
 * than strictly needed costs nothing until it's looked at.
 */

type QueryKeys = readonly (readonly unknown[])[];

/**
 * The invoices themselves, the expenses that point at their lines, the quotes
 * they were made from (a deleted or voided invoice can be made again), and the
 * credit notes made from them or applied to them (deleting an invoice hands
 * its applied credit back; editing one changes what's left to credit).
 */
const INVOICE_RECORDS = [
  [k.invoices.getAll],
  [k.invoices.stats],
  [k.invoices.getById],
  [k.invoices.outstanding],
  [k.expenses.getAll],
  [k.expenses.stats],
  [k.expenses.getById],
  [k.expenses.invoiceCosts],
  [k.quotations.getAll],
  [k.quotations.getById],
  [k.creditNotes.getAll],
  [k.creditNotes.getById],
  [k.creditNotes.draft],
  [k.creditNotes.customerCredit],
] as const;

/** Credit notes, and the customer credit they add up to. */
const CREDIT_NOTE_RECORDS = [
  [k.creditNotes.getAll],
  [k.creditNotes.getById],
  [k.creditNotes.draft],
  [k.creditNotes.customerCredit],
] as const;

/** Schedules for costs that come round again. */
const RECURRING_EXPENSES = [
  [k.recurringExpenses.getAll],
  [k.recurringExpenses.getById],
  [k.recurringExpenses.summary],
  // The expense strip counts what the schedules will record next.
  [k.expenses.stats],
] as const;

/** Quotes, and the job cards and customers that list them. They hold no money. */
const QUOTATION_RECORDS = [
  [k.quotations.getAll],
  [k.quotations.getById],
  [k.quotations.summary],
  [k.jobCards.getById],
] as const;

/** Everything worked out from what's been billed and paid. */
const RECEIVABLES = [
  [k.payments.all],
  [k.jobCards.getAll],
  [k.jobCards.getById],
  [k.jobCards.financials],
  [k.customers.getAll],
  [k.customers.getById],
  [k.customers.stats],
  [k.customers.statement],
  [k.analytics.dashboard],
] as const;

/** Money in and out of the business's accounts. */
const ACCOUNTS = [
  [k.accountStatements.get],
  [k.accountStatements.business],
  [k.analytics.dashboard],
] as const;

/** Spending, and the job-card and invoice profit it comes out of. */
const COSTS = [
  [k.expenses.getAll],
  [k.expenses.stats],
  [k.expenses.getById],
  [k.expenses.invoiceCosts],
  [k.jobCards.getAll],
  [k.jobCards.getById],
  [k.jobCards.financials],
  [k.analytics.dashboard],
] as const;

/**
 * Stock on the shelf. Every stock write can re-cost later issues (a purchase
 * entered late, a count), so every stock view is out of date at once.
 */
const STOCK = [
  [k.stock.items],
  [k.stock.ledger],
  [k.stock.purchases],
  [k.stock.purchase],
  [k.stock.issues],
  [k.stock.adjustments],
  [k.stock.adjustment],
  [k.items.getAll],
  [k.items.getById],
] as const;

/** A new document takes the next number, so the next form needs the one after. */
const NUMBER_SERIES = [[k.organizations.transactionSeries]] as const;

const JOB_CARDS = [
  [k.jobCards.getAll],
  [k.jobCards.getById],
  [k.jobCards.financials],
] as const;

const INSPECTIONS = [
  [k.inspections.getAll],
  [k.inspections.getById],
  [k.inspections.vehicleHistory],
] as const;

/**
 * The activity log and each record's history: every change writes an entry,
 * so every group below makes them out of date too.
 */
const ACTIVITY = [[k.activity.list]] as const;

const join = (...groups: QueryKeys[]): QueryKeys => [
  ...groups.flat(),
  ...ACTIVITY,
];

export const invalidates = {
  /** Created, edited, written off, recalculated, deleted, or a balance carried. */
  invoice: join(INVOICE_RECORDS, RECEIVABLES),
  invoiceCreated: join(INVOICE_RECORDS, RECEIVABLES, NUMBER_SERIES),

  /** Edits, pauses and stops: only the schedules change. */
  recurringExpense: join(RECURRING_EXPENSES),
  /**
   * Creating (when it starts today), resuming and "Record now" may record an
   * expense, which moves the expense list, the account and the numbering.
   */
  recurringExpenseRecorded: join(
    RECURRING_EXPENSES,
    COSTS,
    ACCOUNTS,
    NUMBER_SERIES,
  ),

  quotation: join(QUOTATION_RECORDS),
  quotationCreated: join(QUOTATION_RECORDS, NUMBER_SERIES),
  /** Making the invoice is a new invoice as well as a changed quote. */
  quotationConverted: join(
    QUOTATION_RECORDS,
    INVOICE_RECORDS,
    RECEIVABLES,
    NUMBER_SERIES,
  ),

  /**
   * Every credit note write moves invoice balances and what the customer owes:
   * applying lowers a balance, voiding or removing an application raises it.
   */
  creditNote: join(CREDIT_NOTE_RECORDS, INVOICE_RECORDS, RECEIVABLES),
  creditNoteCreated: join(
    CREDIT_NOTE_RECORDS,
    INVOICE_RECORDS,
    RECEIVABLES,
    NUMBER_SERIES,
  ),
  /** A refund is money out of an account, so its statement moves too. */
  creditNoteRefund: join(
    CREDIT_NOTE_RECORDS,
    INVOICE_RECORDS,
    RECEIVABLES,
    ACCOUNTS,
  ),

  /** Payments move invoice balances and the account they were paid into. */
  payment: join(INVOICE_RECORDS, RECEIVABLES, ACCOUNTS),
  paymentCreated: join(INVOICE_RECORDS, RECEIVABLES, ACCOUNTS, NUMBER_SERIES),

  expense: join(COSTS, ACCOUNTS),

  /** Tracking on or off, or opening stock: only the shelf moves. */
  stockItem: join(STOCK),
  /**
   * A purchase is money out of an account, and can re-cost the parts issued
   * after it (so job and invoice costs move too).
   */
  stockPurchase: join(STOCK, COSTS, ACCOUNTS),
  stockPurchaseCreated: join(STOCK, COSTS, ACCOUNTS, NUMBER_SERIES),
  /** Parts used, returned or counted: costs on jobs, invoices and the P&L. */
  stockMovement: join(STOCK, COSTS),
  stockCountCreated: join(STOCK, COSTS, NUMBER_SERIES),
  /**
   * The list itself, and everything that shows a category's name: renaming
   * one renames it on every expense, and deleting with "move to" moves them.
   */
  expenseCategory: join(
    [[k.expenseCategories.getAll]],
    COSTS,
    RECURRING_EXPENSES,
    [[k.accountStatements.business]],
  ),
  expenseCreated: join(COSTS, ACCOUNTS, NUMBER_SERIES),
  /** The invoice costs form can take parts off the shelf too. */
  invoiceCostsRecorded: join(COSTS, ACCOUNTS, NUMBER_SERIES, STOCK),

  /** A transfer moves both accounts' statements. */
  accountTransfer: join(
    [[k.accountTransfers.getAll], [k.accountTransfers.getById]],
    ACCOUNTS,
  ),

  /**
   * Job card edits show on its invoices and expenses (which follow the job
   * card), and linking an invoice moves the job card's billed figures.
   */
  jobCard: join(JOB_CARDS, INVOICE_RECORDS, RECEIVABLES),
  jobCardCreated: join(JOB_CARDS, [[k.analytics.dashboard]], NUMBER_SERIES),
  /**
   * Its invoices lose the link, and it may take its expenses (money out of an
   * account) and inspections with it.
   */
  jobCardDeleted: join(
    JOB_CARDS,
    INVOICE_RECORDS,
    RECEIVABLES,
    COSTS,
    ACCOUNTS,
    INSPECTIONS,
  ),
  /** Files and the like, seen only on the job card. */
  jobCardDetail: JOB_CARDS,
  jobCardInspection: join(JOB_CARDS, INSPECTIONS),

  inspection: join(INSPECTIONS, JOB_CARDS),
  inspectionCreated: join(INSPECTIONS, JOB_CARDS, NUMBER_SERIES),

  /** A customer's name and details show on their invoices, job cards and payments. */
  customer: join(
    [[k.customers.getAll], [k.customers.getById], [k.customers.statement]],
    [[k.invoices.getAll], [k.invoices.getById]],
    [[k.payments.all]],
    JOB_CARDS,
  ),
  customerCreated: [[k.customers.getAll]],
  /**
   * Everything of the merged customer moves to the kept one: their money,
   * work, vehicles, reminders and paperwork all show a different customer.
   */
  customerMerged: join(
    [
      [k.customers.getAll],
      [k.customers.getById],
      [k.customers.stats],
      [k.customers.statement],
    ],
    INVOICE_RECORDS,
    RECEIVABLES,
    QUOTATION_RECORDS,
    JOB_CARDS,
    INSPECTIONS,
    [[k.vehicles.getAll], [k.vehicles.getByClient], [k.vehicles.getById]],
    [[k.reminders.getAll], [k.reminders.upcoming]],
    [[k.paperwork.getAll], [k.paperwork.getById]],
  ),

  /** Vehicles show on job cards, inspections and expenses. */
  vehicle: join(
    [[k.vehicles.getAll], [k.vehicles.getByClient], [k.vehicles.getById]],
    JOB_CARDS,
    INSPECTIONS,
    [[k.expenses.getAll], [k.expenses.getById]],
  ),

  item: [[k.items.getAll], [k.items.getById], [k.items.getSimple]],

  /** Assigned technicians show on job cards. */
  technician: join(
    [[k.technicians.getAll], [k.technicians.getById]],
    JOB_CARDS,
  ),

  /** An account's name shows on every payment, expense and statement using it. */
  bankAccount: join(
    [[k.organizations.bankAccounts]],
    [[k.payments.all], [k.expenses.getAll], [k.expenses.getById]],
    [[k.accountTransfers.getAll], [k.accountTransfers.getById]],
    ACCOUNTS,
  ),
} satisfies Record<string, QueryKeys>;
