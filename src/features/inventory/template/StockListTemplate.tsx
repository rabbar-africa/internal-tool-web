import { useMemo, useState } from "react";
import { Button, Flex, HStack, Stack, Text } from "@chakra-ui/react";
import { type ColumnDef } from "@tanstack/react-table";
import { useNavigate } from "react-router-dom";
import { CustomTable, type TableAction } from "@/components/table";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCell, StatStrip } from "@/components/common/StatStrip";
import EmptyStateComponent from "@/components/common/EmptyState";
import { SearchInput } from "@/components/input/SearchInput";
import { MAX_LENGTH } from "@/shared/constants/input-limits";
import { PlanLockedCard } from "@/features/billing/components/PlanLock";
import { useFormatMoney } from "@/hooks/useFormatMoney";
import { useUrlState } from "@/hooks/useUrlState";
import { RouteConstants } from "@/shared/constants/routes";
import type { StockItem } from "@/shared/interface/inventory";
import { useStockItemsQuery } from "../api/query";
import { IssueStockModal } from "../components/IssueStockModal";
import { OpeningStockModal } from "../components/OpeningStockModal";
import {
  ListCard,
  LowStockBadge,
  StockPlanNotice,
  TwoLines,
  useStockAccess,
} from "../components/StockBits";
import { StockTabs } from "../components/StockTabs";
import { TrackItemModal } from "../components/TrackItemModal";
import { formatQty, qtyWithUnit } from "../utils/stock";

const FILTER_SCHEMA = {
  page: { defaultValue: 1 },
  limit: { defaultValue: 20 },
  search: { defaultValue: "" },
  low: { defaultValue: "" },
};

export function StockListTemplate() {
  const navigate = useNavigate();
  const { formatMoney } = useFormatMoney();
  const access = useStockAccess();
  const [filters, setFilters] = useUrlState(FILTER_SCHEMA, { replace: true });
  const [searchInput, setSearchInput] = useState(filters.search);
  const [tracking, setTracking] = useState(false);
  const [opening, setOpening] = useState(false);
  const [issuing, setIssuing] = useState<StockItem | null | undefined>();

  // The whole shelf, whatever the filters: for the strip and the empty state.
  const all = useStockItemsQuery({ limit: 1 });
  const low = useStockItemsQuery({ limit: 1, lowStock: "true" });
  const { data, isLoading, isFetching } = useStockItemsQuery({
    page: filters.page,
    limit: filters.limit,
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.low ? { lowStock: "true" as const } : {}),
  });
  const items = data?.data ?? [];
  const meta = data?.meta;
  const tracked = all.data?.meta.total ?? 0;
  const lowCount = low.data?.meta.total ?? 0;
  const nothingYet = !all.isLoading && tracked === 0;

  const toItem = (item: StockItem) =>
    navigate(RouteConstants.stock.item.generate({ id: item.id }));

  const columns = useMemo<ColumnDef<StockItem>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Item",
        cell: ({ row }) => (
          <TwoLines
            top={row.original.name}
            bottom={row.original.partNumber ?? undefined}
          />
        ),
      },
      {
        accessorKey: "quantityOnHand",
        header: "On the Shelf",
        cell: ({ row }) => (
          <HStack gap="2">
            <Text
              textStyle="small-regular"
              fontWeight="600"
              color={row.original.quantityOnHand < 0 ? "red.500" : "gray.500"}
            >
              {qtyWithUnit(row.original.quantityOnHand, row.original.unit)}
            </Text>
            {row.original.lowStock && <LowStockBadge />}
          </HStack>
        ),
      },
      {
        accessorKey: "reorderLevel",
        header: "Reorder At",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.400">
            {row.original.reorderLevel == null
              ? "—"
              : formatQty(row.original.reorderLevel)}
          </Text>
        ),
      },
      {
        accessorKey: "averageCost",
        header: "Average Cost",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.500">
            {formatMoney(row.original.averageCost)}
          </Text>
        ),
      },
      {
        accessorKey: "value",
        header: "Value",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.500" fontWeight="600">
            {formatMoney(row.original.value)}
          </Text>
        ),
      },
    ],
    [formatMoney],
  );

  const actions: TableAction<StockItem>[] = [
    { label: "View history", value: "view", onClick: toItem },
    {
      label: "Take parts off the shelf",
      value: "issue",
      hidden: () => !access.canCreate,
      onClick: (item) => setIssuing(item),
    },
    {
      label: "Buy more",
      value: "buy",
      hidden: () => !access.canCreate,
      onClick: (item) =>
        navigate(
          `${RouteConstants.stock.purchaseCreate.path}?itemId=${item.id}`,
        ),
    },
  ];

  if (nothingYet && !access.onPlan) {
    return (
      <Stack gap="6">
        <PageHeader
          title="Stock"
          subtitle="Parts on the shelf, costed when used"
        />
        <PlanLockedCard feature="inventory" />
      </Stack>
    );
  }

  return (
    <>
      <Stack gap="6">
        <PageHeader
          title="Stock"
          subtitle="Parts on the shelf, costed on each job at what they cost you"
          action={
            access.canCreate ? (
              <Flex gap="2" wrap="wrap">
                <Button variant="outline" onClick={() => setTracking(true)}>
                  Track an Item
                </Button>
                {tracked > 0 && (
                  <Button variant="outline" onClick={() => setIssuing(null)}>
                    Take Parts
                  </Button>
                )}
                <Button
                  onClick={() =>
                    navigate(RouteConstants.stock.purchaseCreate.path)
                  }
                  disabled={tracked === 0}
                >
                  Record Purchase
                </Button>
              </Flex>
            ) : undefined
          }
        />

        <StockTabs active="stock" />
        {!access.onPlan && <StockPlanNotice />}

        {nothingYet ? (
          <ListCard>
            <EmptyStateComponent
              height="40vh"
              title="Nothing kept in stock yet"
              description="Choose the products you keep on the shelf. Then record what you buy (or what's already there), and take parts off the shelf for each job: the job's profit counts what they cost you."
              buttonText={access.canCreate ? "Track an Item" : undefined}
              onPrimaryClick={() => setTracking(true)}
            />
          </ListCard>
        ) : (
          <>
            <StatStrip>
              <StatCell
                dot="primary.300"
                label="Stock value"
                value={formatMoney(all.data?.meta.stockValue ?? 0)}
                note="At what it cost you"
                loading={all.isLoading}
              />
              <StatCell
                dot="blue.400"
                label="Items in stock"
                value={tracked.toLocaleString("en-NG")}
                loading={all.isLoading}
              />
              <StatCell
                dot="orange.400"
                label="Low stock"
                value={lowCount.toLocaleString("en-NG")}
                note={
                  lowCount
                    ? "At or below the reorder level"
                    : "Nothing to reorder"
                }
                loading={low.isLoading}
                onClick={
                  lowCount
                    ? () => setFilters({ low: filters.low ? "" : "1", page: 1 })
                    : undefined
                }
                actionLabel="Show only low stock"
              />
            </StatStrip>

            <ListCard>
              <Flex
                mb="1.5rem"
                gap="3"
                direction={{ base: "column", md: "row" }}
                align={{ md: "center" }}
              >
                <SearchInput
                  placeholder="Search by name or part number"
                  maxLength={MAX_LENGTH.search}
                  value={searchInput}
                  onChange={setSearchInput}
                  onSearch={(val: string) =>
                    setFilters({ search: val, page: 1 })
                  }
                  debounceMs={400}
                  loading={isFetching}
                />
                <Button
                  size="sm"
                  variant={filters.low ? "primary" : "outline"}
                  onClick={() =>
                    setFilters({ low: filters.low ? "" : "1", page: 1 })
                  }
                >
                  Low stock only
                </Button>
                {access.canCreate && (
                  <Button
                    size="sm"
                    variant="ghost"
                    ml={{ md: "auto" }}
                    onClick={() => setOpening(true)}
                  >
                    Opening stock
                  </Button>
                )}
              </Flex>

              <CustomTable
                stickyHeader
                data={items}
                columns={columns}
                loading={isLoading}
                enableActions
                actions={actions}
                onRowClick={(row) => toItem(row.original)}
                pagination={{
                  pageIndex: filters.page - 1,
                  pageSize: filters.limit,
                }}
                setPagination={({ pageIndex }) =>
                  setFilters({ page: pageIndex + 1 })
                }
                pageCount={meta?.totalPages ?? 1}
                totalItems={meta?.total}
                hasNextPage={filters.page < (meta?.totalPages ?? 1)}
                hasPrevPage={filters.page > 1}
              />
            </ListCard>
          </>
        )}
      </Stack>

      <TrackItemModal
        open={tracking}
        onClose={() => setTracking(false)}
        onTracked={(item) => toItem(item)}
      />
      <OpeningStockModal open={opening} onClose={() => setOpening(false)} />
      <IssueStockModal
        open={issuing !== undefined}
        item={issuing}
        onClose={() => setIssuing(undefined)}
      />
    </>
  );
}
