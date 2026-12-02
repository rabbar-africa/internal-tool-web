import { useMemo, useState } from "react";
import { Link, Stack, Text } from "@chakra-ui/react";
import { type ColumnDef } from "@tanstack/react-table";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { TruncatedText } from "@/components/common/TruncatedText";
import { CustomTable, type TableAction } from "@/components/table";
import { useFormatMoney } from "@/hooks/useFormatMoney";
import { RouteConstants } from "@/shared/constants/routes";
import type {
  StockIssue,
  StockIssuesFilter,
} from "@/shared/interface/inventory";
import { useStockIssuesQuery } from "../api/query";
import {
  formatDay,
  formatQty,
  issuePlace,
  technicianName,
} from "../utils/stock";
import { EditIssueModal, ReturnStockModal } from "./IssueChangeModals";
import { TwoLines, useStockAccess } from "./StockBits";

/** Where an issue went, as a link to the job card or invoice. */
function PlaceLink({ issue }: { issue: StockIssue }) {
  const label = issuePlace(issue);
  const to =
    issue.destination === "INVOICE" && issue.invoice
      ? RouteConstants.invoices.detail.generate({ id: issue.invoice.id })
      : issue.destination === "JOB" && issue.jobCard
        ? RouteConstants.jobCards.detail.generate({ id: issue.jobCard.id })
        : null;
  if (!to) {
    return (
      <TruncatedText
        lines={1}
        textStyle="small-regular"
        color="gray.500"
        maxW="16rem"
      >
        {label}
      </TruncatedText>
    );
  }
  return (
    <Link
      asChild
      textStyle="small-regular"
      color="primary.300"
      onClick={(e) => e.stopPropagation()}
    >
      <RouterLink to={to}>
        <TruncatedText lines={1} maxW="16rem">
          {label}
        </TruncatedText>
      </RouterLink>
    </Link>
  );
}

/**
 * Parts taken off the shelf, with Return and Fix. Shared by Stock → Parts
 * used, an item's page and a job card.
 */
export function IssuesTable({
  filter,
  showItem = true,
  showPlace = true,
  pageSize = 20,
  page = 1,
  onPageChange,
}: {
  filter: StockIssuesFilter;
  showItem?: boolean;
  showPlace?: boolean;
  pageSize?: number;
  page?: number;
  onPageChange?: (page: number) => void;
}) {
  const navigate = useNavigate();
  const { formatMoney } = useFormatMoney();
  const access = useStockAccess();
  const [ownPage, setOwnPage] = useState(1);
  const current = onPageChange ? page : ownPage;
  const setPage = onPageChange ?? setOwnPage;
  const [returning, setReturning] = useState<StockIssue | null>(null);
  const [fixing, setFixing] = useState<StockIssue | null>(null);

  const { data, isLoading } = useStockIssuesQuery({
    ...filter,
    page: current,
    limit: pageSize,
  });
  const issues = data?.data ?? [];
  const meta = data?.meta;

  const columns = useMemo<ColumnDef<StockIssue>[]>(
    () => [
      {
        accessorKey: "date",
        header: "Date",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.500" whiteSpace="nowrap">
            {formatDay(row.original.date)}
          </Text>
        ),
      },
      ...(showItem
        ? [
            {
              id: "item",
              header: "Item",
              cell: ({ row }: { row: { original: StockIssue } }) => (
                <Stack gap="0" maxW="16rem">
                  <TruncatedText
                    lines={1}
                    textStyle="small-regular"
                    color="gray.500"
                    fontWeight="500"
                  >
                    {row.original.item.name}
                  </TruncatedText>
                  {row.original.item.partNumber && (
                    <TruncatedText lines={1} fontSize="12px" color="gray.300">
                      {row.original.item.partNumber}
                    </TruncatedText>
                  )}
                </Stack>
              ),
            } satisfies ColumnDef<StockIssue>,
          ]
        : []),
      ...(showPlace
        ? [
            {
              id: "place",
              header: "Used On",
              cell: ({ row }: { row: { original: StockIssue } }) => (
                <PlaceLink issue={row.original} />
              ),
            } satisfies ColumnDef<StockIssue>,
          ]
        : []),
      {
        id: "quantity",
        header: "Used",
        cell: ({ row }) => (
          <TwoLines
            strong={false}
            top={formatQty(row.original.netQuantity)}
            bottom={
              row.original.returnedQuantity
                ? `${formatQty(row.original.quantity)} taken, ${formatQty(row.original.returnedQuantity)} back`
                : undefined
            }
          />
        ),
      },
      {
        id: "cost",
        header: "Cost",
        cell: ({ row }) => (
          <TwoLines
            top={formatMoney(row.original.netAmount)}
            bottom={`${formatMoney(row.original.unitCost)} each`}
          />
        ),
      },
      {
        id: "technician",
        header: "Taken By",
        cell: ({ row }) => (
          <TruncatedText
            lines={1}
            textStyle="small-regular"
            color="gray.400"
            maxW="12rem"
          >
            {technicianName(row.original.technician) || "—"}
          </TruncatedText>
        ),
      },
    ],
    [formatMoney, showItem, showPlace],
  );

  const actions: TableAction<StockIssue>[] = [
    {
      label: "Return to the shelf",
      value: "return",
      hidden: (i) => !access.canCreate || i.netQuantity <= 0,
      onClick: setReturning,
    },
    {
      label: "Fix",
      value: "fix",
      hidden: () => !access.canUpdate,
      onClick: setFixing,
    },
    {
      label: "Item history",
      value: "item",
      hidden: () => !showItem,
      onClick: (i) =>
        navigate(RouteConstants.stock.item.generate({ id: i.itemId })),
    },
  ];

  return (
    <>
      <CustomTable
        data={issues}
        columns={columns}
        loading={isLoading}
        enableActions
        actions={actions}
        pagination={{ pageIndex: current - 1, pageSize }}
        setPagination={({ pageIndex }) => setPage(pageIndex + 1)}
        pageCount={meta?.totalPages ?? 1}
        totalItems={meta?.total}
        hasNextPage={current < (meta?.totalPages ?? 1)}
        hasPrevPage={current > 1}
      />
      <ReturnStockModal issue={returning} onClose={() => setReturning(null)} />
      <EditIssueModal issue={fixing} onClose={() => setFixing(null)} />
    </>
  );
}
