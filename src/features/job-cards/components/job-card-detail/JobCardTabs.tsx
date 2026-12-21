import { useCallback, useMemo, useState } from "react";
import {
  Box,
  Button,
  Flex,
  Tabs,
  Text,
  type TextProps,
} from "@chakra-ui/react";
import { type ColumnDef, type RowSelectionState } from "@tanstack/react-table";
import { useNavigate, useSearchParams } from "react-router-dom";
import moment from "moment";
import {
  CustomTable,
  SelectionActionBar,
  type TableAction,
} from "@/components/table";
import ConsentDialog from "@/components/common/ConsentDialog";
import { toaster } from "@/components/ui";
import { DownloadSimple } from "@/assets/custom";
import { TrashIcon } from "@/assets/custom/TrashIcon";
import { usePermissions } from "@/hooks/usePermissions";
import { useDeleteExpensesBulkMutation } from "@/features/expenses/api/query";
import Status from "@/components/common/Status";
import { TruncatedText } from "@/components/common/TruncatedText";
import { PlusIcon } from "@/assets/custom";
import { RouteConstants } from "@/shared/constants/routes";
import { formatCurrency } from "@/utils/calculations";
import { ExportMenu, jobCardExportScope } from "@/features/exports/components";
import { useServerExport } from "@/features/exports/hooks/useServerExport";
import {
  PAYMENT_MODE_LABELS,
  expenseCategoryLabel,
  type Expense,
} from "@/shared/interface/expense";
import { useExpenseCategories } from "@/features/expense-categories/api";
import type { PaymentModeDto } from "@/shared/interface/payment";
import {
  formatAccountLabel,
  useAccountOptions,
} from "@/features/settings/components/account-details/AccountSelect";
import type {
  JobCardDetail,
  JobCardFile,
  JobCardInspection,
  JobCardInvoice,
  JobCardPayment,
} from "@/shared/interface/job-card";
import {
  useRemoveJobCardFileMutation,
  useUnlinkJobCardInspectionMutation,
  useUnlinkJobCardInvoiceMutation,
} from "../../api/query";
import { LinkInvoiceModal } from "./LinkInvoiceModal";
import { LinkInspectionModal } from "./LinkInspectionModal";
import { AttachFileModal } from "./AttachFileModal";
import { RecordExpenseModal } from "./RecordExpenseModal";
import { QuotationsTable } from "@/features/quotations/components/QuotationsTable";
import { IssuesTable } from "@/features/inventory/components/IssuesTable";
import { IssueStockModal } from "@/features/inventory/components/IssueStockModal";
import { useStockAccess } from "@/features/inventory/components/StockBits";

const scrollAreaProps = { maxW: { base: "xl", lg: "7xl" } };

/**
 * Free text in a cell: one line of at most `maxW`, the rest in a tooltip.
 * Table cells don't wrap, so a long name would otherwise widen its column.
 */
function CellText({ children, ...props }: TextProps & { children: string }) {
  return (
    <TruncatedText
      lines={1}
      textStyle="small-regular"
      color="gray.500"
      maxW="14rem"
      {...props}
    >
      {children}
    </TruncatedText>
  );
}

const invoiceColumns: ColumnDef<JobCardInvoice>[] = [
  {
    accessorKey: "invoiceNumber",
    header: "Invoice #",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500" fontWeight="500">
        {getValue() as string}
      </Text>
    ),
  },
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500">
        {moment(getValue() as string).format("DD MMM YYYY")}
      </Text>
    ),
  },
  {
    accessorKey: "total",
    header: "Total",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500" fontWeight="500">
        {formatCurrency(getValue() as string)}
      </Text>
    ),
  },
  {
    accessorKey: "balance",
    header: "Balance",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500">
        {formatCurrency(getValue() as string)}
      </Text>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <Status
        name={(
          row.original.displayStatus ?? row.original.status
        )?.toLowerCase()}
      />
    ),
  },
];

const paymentColumns: ColumnDef<JobCardPayment>[] = [
  {
    accessorKey: "paymentNumber",
    header: "Payment #",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500" fontWeight="500">
        {getValue() as string}
      </Text>
    ),
  },
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500">
        {moment(getValue() as string).format("DD MMM YYYY")}
      </Text>
    ),
  },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500" fontWeight="500">
        {formatCurrency(getValue() as string)}
      </Text>
    ),
  },
];

const paymentStatusColumn: ColumnDef<JobCardPayment> = {
  accessorKey: "status",
  header: "Status",
  cell: ({ getValue }) => (
    <Status name={(getValue() as string)?.toLowerCase()} />
  ),
};

const inspectionColumns: ColumnDef<JobCardInspection>[] = [
  {
    accessorKey: "jobCode",
    header: "Job Code",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500" fontWeight="500">
        {getValue() as string}
      </Text>
    ),
  },
  {
    accessorKey: "inspectionDate",
    header: "Inspection Date",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500">
        {moment(getValue() as string).format("DD MMM YYYY")}
      </Text>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ getValue }) => (
      <Status name={(getValue() as string)?.toLowerCase()} />
    ),
  },
];

/** The job card's expenses carry only `categoryId`: named from the list. */
function ExpenseCategoryName({ expense }: { expense: Expense }) {
  const { byId } = useExpenseCategories({ includeHidden: true });
  return (
    <CellText maxW="12rem">{expenseCategoryLabel(expense, byId)}</CellText>
  );
}

const expenseColumns: ColumnDef<Expense>[] = [
  {
    accessorKey: "name",
    header: "Item",
    cell: ({ getValue }) => (
      <CellText maxW="18rem">{getValue() as string}</CellText>
    ),
  },
  {
    id: "category",
    header: "Category",
    cell: ({ row }) => <ExpenseCategoryName expense={row.original} />,
  },

  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500" fontWeight="500">
        {formatCurrency(getValue() as string)}
      </Text>
    ),
  },
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500">
        {moment(getValue() as string).format("DD MMM YYYY")}
      </Text>
    ),
  },
];

const formatFileSize = (bytes?: number | null) => {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const fileColumns: ColumnDef<JobCardFile>[] = [
  {
    accessorKey: "fileName",
    header: "File",
    cell: ({ row }) => (
      <CellText maxW="18rem" color="primary.300" fontWeight="500">
        {/* The link ends in its S3 pass (?X-Amz-…), so never name a file by it. */}
        {row.original.fileName || "Untitled file"}
      </CellText>
    ),
  },
  {
    accessorKey: "category",
    header: "Category",
    cell: ({ getValue }) => (
      <CellText maxW="12rem" textTransform="capitalize">
        {((getValue() as string | null) || "—").toLowerCase()}
      </CellText>
    ),
  },
  {
    accessorKey: "fileSize",
    header: "Size",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500">
        {formatFileSize(getValue() as number | null)}
      </Text>
    ),
  },
  {
    accessorKey: "notes",
    header: "Notes",
    cell: ({ getValue }) => (
      <CellText maxW="18rem">{(getValue() as string | null) || "—"}</CellText>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Uploaded",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500">
        {moment(getValue() as string).format("DD MMM YYYY")}
      </Text>
    ),
  },
];

type TabValue =
  | "invoices"
  | "quotes"
  | "payments"
  | "inspections"
  | "expenses"
  | "parts"
  | "files";

const PAYMENT_CSV_HEADERS = {
  paymentNumber: "Payment #",
  date: "Date",
  amount: "Amount",
  mode: "Mode",
  paidInto: "Paid Into",
  referenceNumber: "Reference #",
  status: "Status",
} as const;

// Column keys from GET /exports/modules.
const EXPENSE_EXPORT_COLUMNS = [
  "name",
  "customerName",
  "vehicle",
  "vehicleRegistration",
  "amount",
  "date",
  "paidThrough",
  "expenseNumber",
  "category",
  "invoiceNumber",
  "vendorName",
  "quantity",
  "unitCost",
  "paymentMode",
];

const modeLabel = (mode?: string | null) =>
  mode ? (PAYMENT_MODE_LABELS[mode as PaymentModeDto] ?? mode) : "";

export function JobCardTabs({ jobCard }: { jobCard: JobCardDetail }) {
  const navigate = useNavigate();
  // `?tab=` brings someone back to the tab they left, e.g. after recording costs.
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabValue>(
    searchParams.get("tab") === "expenses"
      ? "expenses"
      : searchParams.get("tab") === "parts"
        ? "parts"
        : "invoices",
  );
  const [recordExpenseOpen, setRecordExpenseOpen] = useState(false);
  const [takePartsOpen, setTakePartsOpen] = useState(false);

  const { canDelete, has, can } = usePermissions();
  const canReadQuotes = has("read:quotations");
  // A job's expenses add up to its profit, so they follow the `finance` view
  // rule; the API sends null in their place otherwise.
  const showExpenses = can("finance") && jobCard.expenses !== null;
  // Parts from stock: whoever reads stock (the storekeeper too).
  const showParts = has("read:inventory");
  const stockAccess = useStockAccess();
  const expenses = useMemo(() => jobCard.expenses ?? [], [jobCard.expenses]);
  // A link to ?tab=expenses from someone who can't see them lands on invoices.
  const currentTab =
    activeTab === "expenses" && !showExpenses ? "invoices" : activeTab;
  // Expenses ticked on the Expenses tab, by id, for deleting together.
  const [expenseSelection, setExpenseSelection] = useState<RowSelectionState>(
    {},
  );
  const [confirmDeleteExpenses, setConfirmDeleteExpenses] = useState(false);
  const { mutateAsync: deleteExpenses, isPending: isDeletingExpenses } =
    useDeleteExpensesBulkMutation();
  const selectedExpenses = useMemo(
    () => expenses.filter((expense) => expenseSelection[expense.id]),
    [expenses, expenseSelection],
  );

  const { run: runExpenseExport, isPending: isExportingExpenses } =
    useServerExport("expenses");

  const handleDeleteExpenses = async () => {
    const result = await deleteExpenses(
      selectedExpenses.map((expense) => expense.id),
    );
    const deleted = result.data?.deleted ?? 0;
    toaster.create({
      type: "success",
      description: `${deleted} ${deleted === 1 ? "expense" : "expenses"} deleted`,
    });
    setExpenseSelection({});
    setConfirmDeleteExpenses(false);
  };

  // The job card only carries each record's account id, so name them here.
  const { accounts } = useAccountOptions({ includeCash: true });
  const accountName = useCallback(
    (id?: string | null) => {
      const account = accounts.find((a) => a.id === id);
      return account ? formatAccountLabel(account) : "";
    },
    [accounts],
  );
  const expenseTableColumns = useMemo<ColumnDef<Expense>[]>(
    () => [
      ...expenseColumns,
      {
        id: "paidFrom",
        header: "Paid From",
        cell: ({ row }) => (
          <CellText>
            {accountName(row.original.paidThroughAccountId) || "—"}
          </CellText>
        ),
      },
    ],
    [accountName],
  );
  // Where the money went, not how it came: the account it was paid into.
  const paymentTableColumns = useMemo<ColumnDef<JobCardPayment>[]>(
    () => [
      ...paymentColumns,
      {
        id: "paidInto",
        header: "Paid Into",
        cell: ({ row }) => (
          <CellText>
            {accountName(row.original.depositToAccountId) || "—"}
          </CellText>
        ),
      },
      paymentStatusColumn,
    ],
    [accountName],
  );
  const paymentsCsv = jobCard.payments.map((payment) => ({
    paymentNumber: payment.paymentNumber,
    date: payment.date.slice(0, 10),
    amount: payment.amount,
    mode: modeLabel(payment.mode),
    paidInto: accountName(payment.depositToAccountId),
    referenceNumber: payment.referenceNumber ?? "",
    status: payment.status,
  }));
  // A void invoice's work isn't happening, so nothing to cost against it.
  const exportScope = jobCardExportScope(jobCard.id, jobCard.jobNumber);

  const costableInvoices = jobCard.invoices.filter(
    (invoice) => !["VOID", "DELETED"].includes(invoice.status?.toUpperCase()),
  );
  const recordOtherExpense = () =>
    navigate(`${RouteConstants.expenses.create.path}?jobCardId=${jobCard.id}`);
  const [linkInvoiceOpen, setLinkInvoiceOpen] = useState(false);
  const [linkInspectionOpen, setLinkInspectionOpen] = useState(false);
  const [attachFileOpen, setAttachFileOpen] = useState(false);

  const { mutateAsync: unlinkInvoice } = useUnlinkJobCardInvoiceMutation();
  const { mutateAsync: unlinkInspection } =
    useUnlinkJobCardInspectionMutation();
  const { mutateAsync: removeFile } = useRemoveJobCardFileMutation();

  const invoiceActions: TableAction<JobCardInvoice>[] = [
    {
      label: "View",
      value: "view",
      onClick: (invoice) =>
        navigate(RouteConstants.invoices.detail.generate({ id: invoice.id })),
    },
    {
      label: "Unlink",
      value: "unlink",
      variant: "destructive",
      separator: true,
      onClick: (invoice) =>
        unlinkInvoice({ jobCardId: jobCard.id, invoiceId: invoice.id }),
    },
  ];

  const inspectionActions: TableAction<JobCardInspection>[] = [
    {
      label: "View",
      value: "view",
      onClick: (inspection) =>
        navigate(
          RouteConstants.inspection.inspectionDetails.generate({
            id: inspection.id,
          }),
        ),
    },
    {
      label: "Unlink",
      value: "unlink",
      variant: "destructive",
      separator: true,
      onClick: (inspection) =>
        unlinkInspection({
          jobCardId: jobCard.id,
          inspectionId: inspection.id,
        }),
    },
  ];

  const expenseActions: TableAction<Expense>[] = [
    {
      label: "Edit",
      value: "edit",
      onClick: (expense) =>
        navigate(
          RouteConstants.expenses.edit.generate(
            { id: expense.id },
            // So saving brings them back to this job card.
            { jobCardId: jobCard.id },
          ),
        ),
    },
  ];

  const fileActions: TableAction<JobCardFile>[] = [
    {
      label: "Open",
      value: "open",
      onClick: (file) => window.open(file.fileUrl, "_blank"),
    },
    {
      label: "Remove",
      value: "remove",
      variant: "destructive",
      separator: true,
      onClick: (file) => removeFile({ jobCardId: jobCard.id, fileId: file.id }),
    },
  ];

  const addButton = (label: string, onClick: () => void) => (
    <Button
      size="sm"
      variant="outline"
      borderColor="primary.300"
      color="primary.300"
      onClick={onClick}
    >
      <PlusIcon />
      {label}
    </Button>
  );

  return (
    <>
      <Box
        bg="white"
        rounded="xl"
        borderWidth="1px"
        borderColor="gray.75"
        shadow="xs"
        overflow="hidden"
      >
        <Tabs.Root
          value={currentTab}
          onValueChange={({ value }) => {
            setActiveTab(value as TabValue);
            // Ticks belong to the Expenses tab; leaving it drops them.
            setExpenseSelection({});
          }}
        >
          <Tabs.List
            px="6"
            pt="3"
            borderBottomWidth="1px"
            borderColor="gray.75"
            bg="gray.50/50"
          >
            <Tabs.Trigger value="invoices" fontSize="13px">
              Invoices ({jobCard.invoices.length})
            </Tabs.Trigger>
            {canReadQuotes && (
              <Tabs.Trigger value="quotes" fontSize="13px">
                Quotes ({jobCard.quotations?.length ?? 0})
              </Tabs.Trigger>
            )}
            <Tabs.Trigger value="payments" fontSize="13px">
              Payments ({jobCard.payments.length})
            </Tabs.Trigger>
            <Tabs.Trigger value="inspections" fontSize="13px">
              Inspections ({jobCard.inspections.length})
            </Tabs.Trigger>
            {showExpenses && (
              <Tabs.Trigger value="expenses" fontSize="13px">
                Expenses ({expenses.length})
              </Tabs.Trigger>
            )}
            {showParts && (
              <Tabs.Trigger value="parts" fontSize="13px">
                Parts
                {jobCard.partsFromStock
                  ? ` (${jobCard.partsFromStock.length})`
                  : ""}
              </Tabs.Trigger>
            )}
            <Tabs.Trigger value="files" fontSize="13px">
              Files ({jobCard.files.length})
            </Tabs.Trigger>
          </Tabs.List>

          <Tabs.Content value="invoices" px="4" pb="4" pt="3">
            <Flex justify="flex-end" gap="2" mb="3">
              {addButton("Link Invoice", () => setLinkInvoiceOpen(true))}
              <Button
                size="sm"
                onClick={() =>
                  navigate(
                    `${RouteConstants.invoices.create.path}?jobCardId=${jobCard.id}`,
                  )
                }
              >
                <PlusIcon />
                New Invoice
              </Button>
            </Flex>
            <CustomTable
              data={jobCard.invoices}
              columns={invoiceColumns}
              enableActions
              actions={invoiceActions}
              onRowClick={(row) =>
                navigate(
                  RouteConstants.invoices.detail.generate({
                    id: row.original.id,
                  }),
                )
              }
              tableScrollAreaProps={scrollAreaProps}
            />
          </Tabs.Content>

          {canReadQuotes && (
            <Tabs.Content value="quotes" px="4" pb="4" pt="3">
              <QuotationsTable
                filter={{ jobCardId: jobCard.id }}
                newQuoteParams={{ jobCardId: jobCard.id }}
              />
            </Tabs.Content>
          )}

          <Tabs.Content value="payments" px="4" pb="4" pt="3">
            <Flex justify="flex-end" mb="3">
              <ExportMenu
                size="sm"
                data={paymentsCsv}
                filename={`${jobCard.jobNumber}-payments`}
                headers={PAYMENT_CSV_HEADERS}
                module="payments_received"
                scope={exportScope}
              />
            </Flex>
            <CustomTable
              data={jobCard.payments}
              columns={paymentTableColumns}
              onRowClick={(row) =>
                navigate(
                  RouteConstants.payments.detail.generate({
                    id: row.original.id,
                  }),
                )
              }
              tableScrollAreaProps={scrollAreaProps}
            />
          </Tabs.Content>

          <Tabs.Content value="inspections" px="4" pb="4" pt="3">
            <Flex justify="flex-end" mb="3">
              {addButton("Link Inspection", () => setLinkInspectionOpen(true))}
            </Flex>
            <CustomTable
              data={jobCard.inspections}
              columns={inspectionColumns}
              enableActions
              actions={inspectionActions}
              onRowClick={(row) =>
                navigate(
                  RouteConstants.inspection.inspectionDetails.generate({
                    id: row.original.id,
                  }),
                )
              }
              tableScrollAreaProps={scrollAreaProps}
            />
          </Tabs.Content>

          {showExpenses && (
            <Tabs.Content value="expenses" px="4" pb="4" pt="3">
              <Flex justify="flex-end" gap="2" mb="3" wrap="wrap">
                <ExportMenu
                  size="sm"
                  module="expenses"
                  scope={exportScope}
                  serverView={{
                    filters: { jobCardId: jobCard.id },
                    selectedIds: selectedExpenses.map((expense) => expense.id),
                    columns: EXPENSE_EXPORT_COLUMNS,
                    total: expenses.length,
                  }}
                />
                <Button
                  size="sm"
                  onClick={() =>
                    // With nothing invoiced yet there's nothing to ask.
                    costableInvoices.length
                      ? setRecordExpenseOpen(true)
                      : recordOtherExpense()
                  }
                >
                  <PlusIcon />
                  Add Expense
                </Button>
              </Flex>
              <CustomTable
                data={expenses}
                columns={expenseTableColumns}
                enableActions
                actions={expenseActions}
                enableRowSelection
                rowSelection={expenseSelection}
                onRowSelectionChange={setExpenseSelection}
                getRowId={(row) => row.id}
                showSelectionSummary={false}
                tableScrollAreaProps={scrollAreaProps}
              />
            </Tabs.Content>
          )}

          {showParts && (
            <Tabs.Content value="parts" px="4" pb="4" pt="3">
              <Flex
                justify="space-between"
                align="center"
                gap="2"
                mb="3"
                wrap="wrap"
              >
                <Text fontSize="12px" color="gray.300">
                  Parts taken off the shelf for this job, at what they cost you
                </Text>
                {stockAccess.canCreate && (
                  <Button size="sm" onClick={() => setTakePartsOpen(true)}>
                    <PlusIcon />
                    Take Parts
                  </Button>
                )}
              </Flex>
              {currentTab === "parts" && (
                <IssuesTable filter={{ jobCardId: jobCard.id }} pageSize={10} />
              )}
              <IssueStockModal
                open={takePartsOpen}
                jobCardId={jobCard.id}
                onClose={() => setTakePartsOpen(false)}
              />
            </Tabs.Content>
          )}

          <Tabs.Content value="files" px="4" pb="4" pt="3">
            <Flex justify="flex-end" mb="3">
              {addButton("Attach File", () => setAttachFileOpen(true))}
            </Flex>
            <CustomTable
              data={jobCard.files}
              columns={fileColumns}
              enableActions
              actions={fileActions}
              onRowClick={(row) => window.open(row.original.fileUrl, "_blank")}
              tableScrollAreaProps={scrollAreaProps}
            />
          </Tabs.Content>
        </Tabs.Root>
      </Box>

      <LinkInvoiceModal
        open={linkInvoiceOpen}
        onClose={() => setLinkInvoiceOpen(false)}
        jobCardId={jobCard.id}
        clientId={jobCard.clientId}
        linkedInvoiceIds={jobCard.invoices.map((invoice) => invoice.id)}
      />
      <LinkInspectionModal
        open={linkInspectionOpen}
        onClose={() => setLinkInspectionOpen(false)}
        jobCardId={jobCard.id}
        linkedInspectionIds={jobCard.inspections.map(
          (inspection) => inspection.id,
        )}
      />
      <RecordExpenseModal
        open={recordExpenseOpen}
        onClose={() => setRecordExpenseOpen(false)}
        invoices={costableInvoices}
        onSelectInvoice={(invoiceId) =>
          navigate(
            RouteConstants.invoices.costs.generate(
              { id: invoiceId },
              { jobCardId: jobCard.id },
            ),
          )
        }
        onSelectOther={recordOtherExpense}
      />
      <AttachFileModal
        open={attachFileOpen}
        onClose={() => setAttachFileOpen(false)}
        jobCardId={jobCard.id}
      />

      <SelectionActionBar
        count={activeTab === "expenses" ? selectedExpenses.length : 0}
        onClear={() => setExpenseSelection({})}
      >
        <Button
          size="sm"
          variant="outline"
          loading={isExportingExpenses}
          onClick={() =>
            runExpenseExport({
              ids: selectedExpenses.map((expense) => expense.id),
              columns: EXPENSE_EXPORT_COLUMNS,
            })
          }
        >
          <DownloadSimple boxSize="3.5" />
          Export ({selectedExpenses.length})
        </Button>
        {canDelete("expenses") && (
          <Button
            size="sm"
            variant="outline"
            borderColor="error.300"
            color="error.300"
            _hover={{ bg: "error.50" }}
            onClick={() => setConfirmDeleteExpenses(true)}
          >
            <TrashIcon boxSize="3.5" />
            Delete ({selectedExpenses.length})
          </Button>
        )}
      </SelectionActionBar>

      <ConsentDialog
        open={confirmDeleteExpenses}
        onOpenChange={({ open }) => {
          if (!open && !isDeletingExpenses) setConfirmDeleteExpenses(false);
        }}
        heading={`Delete ${selectedExpenses.length} ${
          selectedExpenses.length === 1 ? "expense" : "expenses"
        }?`}
        note={`${formatCurrency(
          selectedExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
        )} in total. They will no longer count against this job's profit.`}
        handleSubmit={() => void handleDeleteExpenses()}
        isLoading={isDeletingExpenses}
      />
    </>
  );
}
