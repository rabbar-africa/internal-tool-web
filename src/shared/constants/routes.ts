import { defineRoute } from "@/utils/route";

// const riskManagementRoutes = {
//    base: defineRoute('/risk-management' as const),
//   riskCatalogue: defineRoute('/risk-management/catalogue' as const),
//   assesmentsTemplates: defineRoute(
//     '/risk-management/assesments-template' as const
//   ),
//   templateDetails: defineRoute(
//     '/risk-management/assesments-template/:id' as const
//   ),
//   editAssessment: defineRoute('/risk-management/edit-assesments/:id' as const),
//   createAssesmentsTemplate: defineRoute(
//     '/risk-management/assesments-template/create' as const
//   ),
//   createRiskAssesments: defineRoute(
//     '/risk-management/create-assesments' as const
//   ),
//   catalogueDetails: defineRoute('/risk-management/catalogue/:id' as const),
//   assessmentsDetails: defineRoute('/risk-management/assessments/:id' as const),
//   advanceSetup: defineRoute('/data-inventory/advance-setup' as const),
//   importRopa: defineRoute('/data-inventory/ropa-import' as const),
//   ropaDetails: defineRoute('/ropa-details/:id' as const),
// } as const;

const auth = {
  login: defineRoute("/auth/login" as const),
  signup: defineRoute("/auth/signup" as const),
  forgotPassword: defineRoute("/auth/forgot-password" as const),
  resetPassword: defineRoute("/auth/reset-password" as const),
  acceptInvite: defineRoute("/auth/accept-invite" as const),
} as const;

const overview = {
  base: defineRoute("/" as const),
} as const;

const inspection = {
  base: defineRoute("/inspection" as const),
  inspectionDetails: defineRoute("/inspection/:id" as const),
  createInspection: defineRoute("/inspection/create" as const),
  edit: defineRoute("/inspection/:id/edit" as const),
} as const;

const invoices = {
  base: defineRoute("/invoices" as const),
  create: defineRoute("/invoices/create" as const),
  detail: defineRoute("/invoices/:id" as const),
  edit: defineRoute("/invoices/:id/edit" as const),
  costs: defineRoute("/invoices/:id/costs" as const),
} as const;

const quotations = {
  base: defineRoute("/quotations" as const),
  create: defineRoute("/quotations/create" as const),
  detail: defineRoute("/quotations/:id" as const),
  edit: defineRoute("/quotations/:id/edit" as const),
} as const;

const creditNotes = {
  base: defineRoute("/credit-notes" as const),
  /** `?invoiceId=` picks the invoice; without it the page asks for one. */
  create: defineRoute("/credit-notes/create" as const),
  detail: defineRoute("/credit-notes/:id" as const),
  edit: defineRoute("/credit-notes/:id/edit" as const),
} as const;

const payments = {
  base: defineRoute("/payments" as const),
  create: defineRoute("/payments/create" as const),
  detail: defineRoute("/payments/:id" as const),
} as const;

const customers = {
  base: defineRoute("/customers" as const),
  create: defineRoute("/customers/create" as const),
  detail: defineRoute("/customers/:id" as const),
  edit: defineRoute("/customers/:id/edit" as const),
} as const;

const items = {
  base: defineRoute("/items" as const),
  create: defineRoute("/items/create" as const),
} as const;

/** Stock on the shelf (Premium). */
const stock = {
  base: defineRoute("/stock" as const),
  item: defineRoute("/stock/items/:id" as const),
  purchases: defineRoute("/stock/purchases" as const),
  purchaseCreate: defineRoute("/stock/purchases/create" as const),
  purchaseDetail: defineRoute("/stock/purchases/:id" as const),
  purchaseEdit: defineRoute("/stock/purchases/:id/edit" as const),
  issues: defineRoute("/stock/issues" as const),
  counts: defineRoute("/stock/counts" as const),
  countCreate: defineRoute("/stock/counts/create" as const),
  countDetail: defineRoute("/stock/counts/:id" as const),
} as const;

const paperwork = {
  base: defineRoute("/paperwork" as const),
} as const;

const expenses = {
  base: defineRoute("/expenses" as const),
  create: defineRoute("/expenses/create" as const),
  bulk: defineRoute("/expenses/bulk" as const),
  recurring: defineRoute("/expenses/recurring" as const),
  recurringCreate: defineRoute("/expenses/recurring/create" as const),
  recurringDetail: defineRoute("/expenses/recurring/:id" as const),
  recurringEdit: defineRoute("/expenses/recurring/:id/edit" as const),
  edit: defineRoute("/expenses/:id/edit" as const),
} as const;

const banking = {
  base: defineRoute("/banking" as const),
  transfers: defineRoute("/banking/transfers" as const),
  statement: defineRoute("/banking/accounts/:id/statement" as const),
} as const;

const jobCards = {
  base: defineRoute("/job-cards" as const),
  create: defineRoute("/job-cards/create" as const),
  detail: defineRoute("/job-cards/:id" as const),
  edit: defineRoute("/job-cards/:id/edit" as const),
} as const;

const technicians = {
  base: defineRoute("/technicians" as const),
} as const;

const reminders = {
  base: defineRoute("/reminders" as const),
  create: defineRoute("/reminders/create" as const),
  scheduleService: defineRoute("/reminders/schedule-service" as const),
  edit: defineRoute("/reminders/:id/edit" as const),
} as const;

const user = {
  base: defineRoute("/user" as const),
  userDetails: defineRoute("/user/:id" as const),
  createUser: defineRoute("/user/create" as const),
} as const;

const transactionLedger = {
  base: defineRoute("/transaction-ledger" as const),
  transactionDetails: defineRoute("/transaction-ledger/:id" as const),
} as const;

const wallet = {
  base: defineRoute("/wallet" as const),
  walletDetails: defineRoute("/wallet/:id" as const),
} as const;

const systemConfiguration = {
  base: defineRoute("/system-configuration" as const),
  rolesAndPermissions: defineRoute("/system-configuration/roles" as const),
  createRole: defineRoute("/system-configuration/roles/create" as const),
  editRole: defineRoute("/system-configuration/roles/:id/edit" as const),
} as const;

const securityAndCompliance = {
  base: defineRoute("/security-and-compliance" as const),
  auditLogs: defineRoute("/security-and-compliance/audit-logs" as const),
} as const;

const apiAndIntegrations = {
  base: defineRoute("/api-and-integrations" as const),
  apiKeys: defineRoute("/api-and-integrations/api-keys" as const),
  createApiKey: defineRoute("/api-and-integrations/api-keys/create" as const),
} as const;

const notifications = {
  base: defineRoute("/notifications" as const),
  emailTemplates: defineRoute("/notifications/email-templates" as const),
  createEmailTemplate: defineRoute(
    "/notifications/email-templates/create" as const,
  ),
} as const;

const reports = {
  base: defineRoute("/reports" as const),
  view: defineRoute("/reports/:key" as const),
} as const;

const support = {
  base: defineRoute("/support" as const),
  tickets: defineRoute("/support/tickets" as const),
  ticketDetails: defineRoute("/support/tickets/:id" as const),
} as const;

const systemLogs = {
  base: defineRoute("/system-logs" as const),
} as const;

const settings = {
  base: defineRoute("/settings" as const),
  generalConfig: defineRoute("/settings/general" as const),
  profile: defineRoute("/settings/profile" as const),
  logo: defineRoute("/settings/logo" as const),
  addresses: defineRoute("/settings/addresses" as const),
  currency: defineRoute("/settings/currency" as const),
  accountDetails: defineRoute("/settings/account-details" as const),
  taxes: defineRoute("/settings/taxes" as const),
  expenseCategories: defineRoute("/settings/expense-categories" as const),
  invoiceTemplates: defineRoute("/settings/invoice-templates" as const),
  createInvoiceTemplate: defineRoute(
    "/settings/invoice-templates/create" as const,
  ),
  editInvoiceTemplate: defineRoute(
    "/settings/invoice-templates/:id/edit" as const,
  ),
  transactionSeries: defineRoute("/settings/transaction-series" as const),
  deleteBusiness: defineRoute("/settings/delete-business" as const),
  profileSettings: defineRoute("/settings/profile" as const),
  accountSettings: defineRoute("/settings/account" as const),
  teamManagement: defineRoute("/settings/team-management" as const),
  billing: defineRoute("/settings/billing" as const),
  roles: defineRoute("/settings/roles" as const),
  activityLog: defineRoute("/settings/activity-log" as const),
  security: defineRoute("/settings/security" as const),
  createTeamMember: defineRoute("/settings/team-management/create" as const),
  editTeamMember: defineRoute("/settings/team-management/:id/edit" as const),
} as const;

// Public billing pages — linked from emails and from Paystack's redirect, so
// they must work without a login.
const billing = {
  pay: defineRoute("/billing/pay/:token" as const),
  callback: defineRoute("/billing/callback" as const),
} as const;

export const RouteConstants = {
  auth,
  billing,
  overview,
  inspection,
  invoices,
  quotations,
  creditNotes,
  payments,
  customers,
  items,
  stock,
  paperwork,
  expenses,
  banking,
  jobCards,
  technicians,
  reminders,
  transactionLedger,
  wallet,
  systemConfiguration,
  securityAndCompliance,
  apiAndIntegrations,
  notifications,
  reports,
  support,
  systemLogs,
  settings,
  user,
} as const;
