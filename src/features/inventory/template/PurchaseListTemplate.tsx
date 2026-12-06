import { useMemo, useState } from "react";
import { Button, Grid, Stack, Text } from "@chakra-ui/react";
import { type ColumnDef } from "@tanstack/react-table";
import { useNavigate } from "react-router-dom";
import { CustomTable } from "@/components/table";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCell, StatStrip } from "@/components/common/StatStrip";
import { CustomInput } from "@/components/input/CustomInput";
import { SearchInput } from "@/components/input/SearchInput";
import { MAX_LENGTH } from "@/shared/constants/input-limits";
import {
  AccountFilterSelect,
  formatAccountLabel,
} from "@/features/settings/components/account-details/AccountSelect";
import { useFormatMoney } from "@/hooks/useFormatMoney";
import { useUrlState } from "@/hooks/useUrlState";
import { RouteConstants } from "@/shared/constants/routes";
import type { StockPurchase } from "@/shared/interface/inventory";
import { useStockPurchasesQuery } from "../api/query";
import {
  ListCard,
  StockPlanNotice,
  TwoLines,
  useStockAccess,
} from "../components/StockBits";
import { StockTabs } from "../components/StockTabs";
import { formatDay } from "../utils/stock";

const FILTER_SCHEMA = {
  page: { defaultValue: 1 },
  limit: { defaultValue: 20 },
  search: { defaultValue: "" },
  from: { defaultValue: "" },
  to: { defaultValue: "" },
  paidThroughAccountId: { defaultValue: "" },
};

/** What a purchase was for, in a few words: "Brake pads, Oil filter +2". */
const linesSummary = (p: StockPurchase) => {
  const names = p.lines.map((l) => l.item.name);
  return names.length > 2
    ? `${names.slice(0, 2).join(", ")} +${names.length - 2}`
    : names.join(", ");
};

export function PurchaseListTemplate() {
  const navigate = useNavigate();
  const { formatMoney } = useFormatMoney();
  const access = useStockAccess();
  const [filters, setFilters] = useUrlState(FILTER_SCHEMA, { replace: true });
  const [searchInput, setSearchInput] = useState(filters.search);

  const { data, isLoading, isFetching } = useStockPurchasesQuery({
    page: filters.page,
    limit: filters.limit,
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
    ...(filters.paidThroughAccountId
      ? { paidThroughAccountId: filters.paidThroughAccountId }
      : {}),
  });
  const purchases = data?.data ?? [];
  const meta = data?.meta;

  const toDetail = (p: StockPurchase) =>
    navigate(RouteConstants.stock.purchaseDetail.generate({ id: p.id }));

  const columns = useMemo<ColumnDef<StockPurchase>[]>(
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
      {
        accessorKey: "purchaseNumber",
        header: "Purchase",
        cell: ({ row }) => (
          <TwoLines
            top={row.original.purchaseNumber}
            bottom={row.original.vendorName ?? undefined}
          />
        ),
      },
      {
        id: "items",
        header: "Items",
        cell: ({ row }) => (
          <Text
            textStyle="small-regular"
            color="gray.500"
            maxW="18rem"
            truncate
          >
            {linesSummary(row.original)}
          </Text>
        ),
      },
      {
        id: "paidFrom",
        header: "Paid From",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.400">
            {row.original.paidThroughAccount
              ? formatAccountLabel(row.original.paidThroughAccount)
              : "—"}
          </Text>
        ),
      },
      {
        accessorKey: "amount",
        header: "Paid",
        cell: ({ row }) => (
          <TwoLines
            top={formatMoney(row.original.amount)}
            bottom={
              row.original.inputVat
                ? `${formatMoney(row.original.inputVat)} VAT to claim`
                : undefined
            }
          />
        ),
      },
    ],
    [formatMoney],
  );

  return (
    <Stack gap="6">
      <PageHeader
        title="Stock"
        subtitle="What you bought for the shelf"
        action={
          access.canCreate ? (
            <Button
              onClick={() => navigate(RouteConstants.stock.purchaseCreate.path)}
            >
              Record Purchase
            </Button>
          ) : undefined
        }
      />
      <StockTabs active="purchases" />
      {!access.onPlan && <StockPlanNotice />}

      <StatStrip>
        <StatCell
          dot="primary.300"
          label="Paid for stock"
          value={formatMoney(meta?.totalAmount ?? 0)}
          note={
            filters.from || filters.to
              ? "In these dates"
              : "All purchases shown"
          }
          loading={isLoading}
        />
        <StatCell
          dot="green.400"
          label="VAT to claim back"
          value={formatMoney(meta?.totalInputVat ?? 0)}
          loading={isLoading}
        />
        <StatCell
          dot="blue.400"
          label="Purchases"
          value={(meta?.total ?? 0).toLocaleString("en-NG")}
          loading={isLoading}
        />
      </StatStrip>

      <ListCard>
        <Grid
          templateColumns={{
            base: "1fr",
            sm: "1fr 1fr",
            xl: "minmax(0, 0.8fr) minmax(0, 0.8fr) minmax(0, 1.2fr) minmax(0, 1.6fr)",
          }}
          alignItems="end"
          mb="1.5rem"
          gap="3"
        >
          <CustomInput
            label="From"
            type="date"
            value={filters.from}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFilters({ from: e.target.value, page: 1 })
            }
          />
          <CustomInput
            label="To"
            type="date"
            value={filters.to}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFilters({ to: e.target.value, page: 1 })
            }
          />
          <AccountFilterSelect
            fullWidth
            value={filters.paidThroughAccountId}
            onChange={(id) => setFilters({ paidThroughAccountId: id, page: 1 })}
          />
          <SearchInput
            placeholder="Search by number, supplier or item"
            maxLength={MAX_LENGTH.search}
            value={searchInput}
            onChange={setSearchInput}
            onSearch={(val: string) => setFilters({ search: val, page: 1 })}
            debounceMs={400}
            loading={isFetching}
            width="100%"
          />
        </Grid>

        <CustomTable
          stickyHeader
          data={purchases}
          columns={columns}
          loading={isLoading}
          onRowClick={(row) => toDetail(row.original)}
          pagination={{ pageIndex: filters.page - 1, pageSize: filters.limit }}
          setPagination={({ pageIndex }) => setFilters({ page: pageIndex + 1 })}
          pageCount={meta?.totalPages ?? 1}
          totalItems={meta?.total}
          hasNextPage={filters.page < (meta?.totalPages ?? 1)}
          hasPrevPage={filters.page > 1}
        />
      </ListCard>
    </Stack>
  );
}
