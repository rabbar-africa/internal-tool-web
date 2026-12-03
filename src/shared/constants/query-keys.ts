export const customQueryKey = {
  search: {
    quick: "quick-search",
  },
  activity: {
    list: "get-activity",
  },
  reports: {
    catalog: "get-report-catalog",
    run: "run-report",
  },
  user: {
    getMe: "get-me",
    getOrganizations: "get-my-organizations",
    getMyPermissions: "get-my-permissions",
    getMyTeams: "get-my-teams",
    getAllMyTeams: "get-all-my-teams",
    getCurrentSubscription: "get-current-subscription",
    validateInvite: "validate-invite-token",
  },

  roles: {
    getAll: "get-all-roles",
    getById: "get-role-by-id",
    getPermissions: "get-role-permissions",
  },
  permissions: {
    getAll: "get-all-permissions",
    grouped: "get-grouped-permissions",
  },
  teams: {
    getAll: "get-all-teams",
    getById: "get-team-by-id",
    createTeam: "create-team",
    addMember: "add-team-member",
    updateMember: "update-team-member",
  },
  members: {
    getAll: "get-all-members",
    getById: "get-member-by-id",
  },
  accountUsers: {
    getAll: "get-all-account-users",
    getById: "get-account-user-by-id",
  },
  adminUsers: {
    getAll: "get-all-admin-users",
    getById: "get-admin-user-by-id",
  },
  customers: {
    getAll: "get-all-customers",
    getById: "get-customer-by-id",
    stats: "get-customer-stats",
    statement: "get-customer-statement",
    eraseImpact: "get-customer-erase-impact",
    deleteImpact: "get-customer-delete-impact",
    mergePreview: "get-customer-merge-preview",
  },
  vehicles: {
    getAll: "get-all-vehicles",
    getByClient: "get-vehicles-by-client",
    getById: "get-vehicle-by-id",
  },
  items: {
    getAll: "get-all-items",
    getById: "get-item-by-id",
    getSimple: "get-item-list-simple",
  },
  // Queries nest under this: ["payments", "list", filter], ["payments", "detail", id].
  payments: { all: "payments" },
  invoices: {
    getAll: "get-all-invoices",
    getById: "get-invoice-by-id",
    outstanding: "get-invoice-outstanding",
    /** The strip above the list: outstanding, overdue, received… */
    stats: "get-invoice-stats",
    deleteImpact: "get-invoice-delete-impact",
  },
  stock: {
    items: "get-stock-items",
    ledger: "get-stock-ledger",
    purchases: "get-stock-purchases",
    purchase: "get-stock-purchase",
    issues: "get-stock-issues",
    adjustments: "get-stock-adjustments",
    adjustment: "get-stock-adjustment",
  },
  recurringExpenses: {
    getAll: "get-all-recurring-expenses",
    getById: "get-recurring-expense-by-id",
    summary: "get-recurring-expense-summary",
  },
  quotations: {
    getAll: "get-all-quotations",
    getById: "get-quotation-by-id",
    summary: "get-quotation-summary",
  },
  creditNotes: {
    getAll: "get-all-credit-notes",
    getById: "get-credit-note-by-id",
    /** An invoice's credit note form: its lines and what's left to credit. */
    draft: "get-credit-note-draft",
    preview: "get-credit-note-preview",
    /** A customer's open credit: credit notes and unused payments. */
    customerCredit: "get-customer-credit",
  },
  inspections: {
    getAll: "get-all-inspections",
    getById: "get-inspection-by-id",
    vehicleHistory: "get-vehicle-inspection-history",
  },
  checklists: {
    getAll: "get-all-checklist-items",
    grouped: "get-grouped-checklist-items",
    categories: "get-checklist-categories",
  },
  jobCards: {
    getAll: "get-all-job-cards",
    getById: "get-job-card-by-id",
    financials: "get-job-card-financials",
    deleteImpact: "get-job-card-delete-impact",
  },
  technicians: {
    getAll: "get-all-technicians",
    getById: "get-technician-by-id",
  },
  expenseCategories: {
    getAll: "get-expense-categories",
  },
  expenses: {
    getAll: "get-all-expenses",
    getById: "get-expense-by-id",
    invoiceCosts: "get-invoice-costs",
    stats: "get-expense-stats",
  },
  accountTransfers: {
    getAll: "get-all-account-transfers",
    getById: "get-account-transfer-by-id",
  },
  accountStatements: {
    get: "get-account-statement",
    business: "get-business-statement",
  },
  paperwork: {
    getAll: "get-all-paperwork",
    getById: "get-paperwork-by-id",
    expiring: "get-expiring-paperwork",
  },
  reminders: {
    getAll: "get-all-reminders",
    getById: "get-reminder-by-id",
    upcoming: "get-upcoming-reminders",
  },
  business: { getAll: "get-all-businesses", getById: "get-business-by-id" },
  analytics: {
    dashboard: "get-dashboard-analytics",
  },
  exports: { modules: "get-export-modules" },
  billing: {
    plans: "get-billing-plans",
    checkoutPreview: "get-billing-checkout-preview",
    payLink: "get-billing-pay-link",
    checkoutStatus: "get-billing-checkout-status",
  },
  team: {
    members: "get-team-members",
    member: "get-team-member",
    invites: "get-user-invites",
  },
  banks: {
    list: "get-banks",
    resolve: "resolve-bank-account",
  },
  organizations: {
    details: "get-organization-details",
    addresses: "get-organization-addresses",
    bankAccounts: "get-organization-bank-accounts",
    currencies: "get-organization-currencies",
    taxes: "get-organization-taxes",
    templates: "get-organization-templates",
    transactionSeries: "get-organization-transaction-series",
    deletion: "get-organization-deletion",
  },
};
