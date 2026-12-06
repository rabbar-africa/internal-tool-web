import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  Flex,
  Grid,
  IconButton,
  Link,
  Stack,
  Text,
} from "@chakra-ui/react";
import { type ColumnDef } from "@tanstack/react-table";
import {
  Link as RouterLink,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { TrashIcon } from "@/assets/custom/TrashIcon";
import { PageHeader } from "@/components/common/PageHeader";
import SectionLoader from "@/components/common/SectionLoader";
import { CustomInput } from "@/components/input/CustomInput";
import { CustomNumberInput } from "@/components/input/CustomNumberInput";
import { CustomTextArea } from "@/components/input/CustomTextArea";
import { CustomTable } from "@/components/table";
import { PlanFeatureGate } from "@/features/billing/components/PlanLock";
import { useFormatMoney } from "@/hooks/useFormatMoney";
import { useUrlState } from "@/hooks/useUrlState";
import { RouteConstants } from "@/shared/constants/routes";
import type {
  StockAdjustment,
  StockAdjustmentLine,
} from "@/shared/interface/inventory";
import { todayIso } from "@/utils/date-of-birth";
import { MAX_LENGTH, TOO_LONG } from "@/shared/constants/input-limits";
import { getStockItems } from "../api/service";
import {
  useCreateStockAdjustmentMutation,
  useStockAdjustmentQuery,
  useStockAdjustmentsQuery,
  useStockLedgerQuery,
} from "../api/query";
import {
  ListCard,
  StockPlanNotice,
  TwoLines,
  useStockAccess,
} from "../components/StockBits";
import {
  StockItemSelect,
  type ChosenItem,
} from "../components/StockItemSelect";
import { StockTabs } from "../components/StockTabs";
import { formatDay, formatQty } from "../utils/stock";

// ─── List ─────────────────────────────────────────────────────────────────

const FILTER_SCHEMA = {
  page: { defaultValue: 1 },
  limit: { defaultValue: 20 },
  from: { defaultValue: "" },
  to: { defaultValue: "" },
};

export function CountListTemplate() {
  const navigate = useNavigate();
  const { formatMoney } = useFormatMoney();
  const access = useStockAccess();
  const [filters, setFilters] = useUrlState(FILTER_SCHEMA, { replace: true });
  const { data, isLoading } = useStockAdjustmentsQuery({
    page: filters.page,
    limit: filters.limit,
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
  });
  const counts = data?.data ?? [];
  const meta = data?.meta;

  const columns = useMemo<ColumnDef<StockAdjustment>[]>(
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
        accessorKey: "adjustmentNumber",
        header: "Count",
        cell: ({ row }) => (
          <TwoLines
            top={row.original.adjustmentNumber}
            bottom={row.original.reason}
          />
        ),
      },
      {
        id: "items",
        header: "Items",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.500">
            {row.original.lines.length}
          </Text>
        ),
      },
      {
        accessorKey: "writtenOff",
        header: "Short (written off)",
        cell: ({ row }) => (
          <Text
            textStyle="small-regular"
            color={row.original.writtenOff ? "red.500" : "gray.400"}
          >
            {row.original.writtenOff
              ? formatMoney(row.original.writtenOff)
              : "—"}
          </Text>
        ),
      },
      {
        accessorKey: "foundOver",
        header: "Over (found)",
        cell: ({ row }) => (
          <Text
            textStyle="small-regular"
            color={row.original.foundOver ? "green.600" : "gray.400"}
          >
            {row.original.foundOver ? formatMoney(row.original.foundOver) : "—"}
          </Text>
        ),
      },
    ],
    [formatMoney],
  );

  return (
    <Stack gap="6">
      <PageHeader
        title="Stock"
        subtitle="Shelf counts against the books: what went missing, what turned up"
        action={
          access.canCreate ? (
            <Button
              onClick={() => navigate(RouteConstants.stock.countCreate.path)}
            >
              New Stock Count
            </Button>
          ) : undefined
        }
      />
      <StockTabs active="counts" />
      {!access.onPlan && <StockPlanNotice />}
      <ListCard>
        <Grid
          templateColumns={{ base: "1fr 1fr", md: "14rem 14rem" }}
          gap="3"
          mb="1.5rem"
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
        </Grid>
        <CustomTable
          data={counts}
          columns={columns}
          loading={isLoading}
          onRowClick={(row) =>
            navigate(
              RouteConstants.stock.countDetail.generate({
                id: row.original.id,
              }),
            )
          }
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

// ─── New count ────────────────────────────────────────────────────────────

interface CountLine {
  key: number;
  itemId: string;
  item: ChosenItem | null;
  counted: string;
}

let nextKey = 1;
const newLine = (item?: ChosenItem | null): CountLine => ({
  key: nextKey++,
  itemId: item?.id ?? "",
  item: item ?? null,
  counted: "",
});

/**
 * A count of the shelf. The API works out what the books said at the end of
 * that day and stores the difference: short is written off at the average,
 * over comes in at the average. `?itemId=` starts with that item.
 */
export function CreateCountTemplate() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const startId = params.get("itemId") ?? "";
  const { data: startLedger } = useStockLedgerQuery(startId);
  const [date, setDate] = useState(todayIso());
  const [reason, setReason] = useState("Stock count");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<CountLine[]>([newLine()]);
  const [loadingAll, setLoadingAll] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { mutateAsync, isPending } = useCreateStockAdjustmentMutation();

  useEffect(() => {
    const item = startLedger?.data.item;
    if (!item) return;
    setLines((current) =>
      current.length === 1 && !current[0].itemId ? [newLine(item)] : current,
    );
  }, [startLedger?.data.item]);

  const setLine = (key: number, changes: Partial<CountLine>) =>
    setLines((current) =>
      current.map((l) => (l.key === key ? { ...l, ...changes } : l)),
    );

  /** Every tracked item, for a full count of the shelf. */
  const countEverything = async () => {
    setLoadingAll(true);
    try {
      const all: ChosenItem[] = [];
      for (let page = 1; page <= 2; page += 1) {
        const res = await getStockItems({ page, limit: 100 });
        all.push(...res.data);
        if (page >= (res.meta.totalPages ?? 1)) break;
      }
      setLines(all.map((item) => newLine(item)));
    } finally {
      setLoadingAll(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!reason.trim()) next.reason = "Say why it was counted";
    else if (reason.trim().length > MAX_LENGTH.adjustmentReason) {
      next.reason = TOO_LONG({ max: MAX_LENGTH.adjustmentReason });
    }
    if (notes.trim().length > MAX_LENGTH.notes) {
      next.notes = TOO_LONG({ max: MAX_LENGTH.notes });
    }
    const filled = lines.filter((l) => l.itemId && l.counted !== "");
    if (!filled.length)
      next.lines = "Enter what you counted for at least one item";
    const seen = new Set<string>();
    lines.forEach((l, i) => {
      if (l.itemId && seen.has(l.itemId))
        next[`item${i}`] = "Already counted above";
      seen.add(l.itemId);
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    const res = await mutateAsync({
      date,
      reason: reason.trim(),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      lines: filled.map((l) => ({
        itemId: l.itemId,
        countedQuantity: Number(l.counted),
      })),
    });
    navigate(RouteConstants.stock.countDetail.generate({ id: res.data.id }), {
      replace: true,
    });
  };

  return (
    <PlanFeatureGate feature="inventory">
      <form onSubmit={save}>
        <Stack gap="6" maxW="52rem">
          <PageHeader
            title="New stock count"
            subtitle="Count what's on the shelf. Anything short is written off at what it cost; anything over comes in at the same."
          />
          <Card.Root borderWidth="1px" borderColor="gray.75" shadow="none">
            <Card.Body>
              <Grid templateColumns={{ base: "1fr", sm: "1fr 2fr" }} gap="4">
                <CustomInput
                  label="Counted on"
                  type="date"
                  required
                  max={todayIso()}
                  value={date}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setDate(e.target.value)
                  }
                />
                <CustomInput
                  label="Reason"
                  required
                  value={reason}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setReason(e.target.value)
                  }
                  placeholder="e.g. Month-end count, Damaged"
                  error={errors.reason}
                  maxLength={MAX_LENGTH.adjustmentReason}
                />
              </Grid>
            </Card.Body>
          </Card.Root>

          <Card.Root borderWidth="1px" borderColor="gray.75" shadow="none">
            <Card.Header pb="0">
              <Flex justify="space-between" align="center" gap="3" wrap="wrap">
                <Box>
                  <Text fontWeight="600" color="gray.500" fontSize=".875rem">
                    What's on the shelf
                  </Text>
                  <Text textStyle="xs" color="gray.200">
                    Leave an item blank to skip it
                  </Text>
                </Box>
                <Button
                  size="sm"
                  variant="outline"
                  loading={loadingAll}
                  onClick={countEverything}
                >
                  Count every item
                </Button>
              </Flex>
            </Card.Header>
            <Card.Body>
              <Stack gap="3">
                {lines.map((l, i) => (
                  <Grid
                    key={l.key}
                    templateColumns={{
                      base: "1fr auto",
                      md: "minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) auto",
                    }}
                    gap="3"
                    alignItems="flex-start"
                  >
                    <Box gridColumn={{ base: "1 / -1", md: "auto" }}>
                      <StockItemSelect
                        value={l.itemId}
                        selected={l.item}
                        onChange={(id, item) =>
                          setLine(l.key, { itemId: id, item: item ?? null })
                        }
                        error={errors[`item${i}`]}
                      />
                    </Box>
                    <Box>
                      <Text textStyle="tiny-semibold" color="gray.300" mb="2">
                        Books say (now)
                      </Text>
                      <Text fontSize="14px" color="gray.500" pt="2">
                        {l.item?.quantityOnHand == null
                          ? "—"
                          : formatQty(l.item.quantityOnHand)}
                      </Text>
                    </Box>
                    <CustomNumberInput
                      label="Counted"
                      precision={3}
                      min={0}
                      allowNegative={false}
                      value={l.counted}
                      onValueChange={(raw: string) =>
                        setLine(l.key, { counted: raw })
                      }
                    />
                    <Box pt={{ md: "7" }}>
                      <IconButton
                        aria-label="Remove item"
                        size="sm"
                        variant="ghost"
                        disabled={lines.length === 1}
                        onClick={() =>
                          setLines((current) =>
                            current.filter((x) => x.key !== l.key),
                          )
                        }
                      >
                        <TrashIcon />
                      </IconButton>
                    </Box>
                  </Grid>
                ))}
                {errors.lines && (
                  <Text fontSize="12px" color="red.500">
                    {errors.lines}
                  </Text>
                )}
                <Box>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={lines.length >= 200}
                    onClick={() => setLines((c) => [...c, newLine()])}
                  >
                    Add an item
                  </Button>
                </Box>
                <Text fontSize="12px" color="gray.300">
                  For a past day, the difference is worked out against what the
                  books said at the end of that day.
                </Text>
              </Stack>
            </Card.Body>
          </Card.Root>

          <CustomTextArea
            label="Notes"
            value={notes}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
              setNotes(e.target.value)
            }
            rows={2}
            maxLength={MAX_LENGTH.notes}
            error={errors.notes}
          />

          <Flex justify="flex-end" gap="3">
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isPending}>
              Save Count
            </Button>
          </Flex>
        </Stack>
      </form>
    </PlanFeatureGate>
  );
}

// ─── One count ────────────────────────────────────────────────────────────

export function CountDetailTemplate() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { formatMoney } = useFormatMoney();
  const { data, isLoading } = useStockAdjustmentQuery(id);
  const count = data?.data;

  const columns = useMemo<ColumnDef<StockAdjustmentLine>[]>(
    () => [
      {
        id: "item",
        header: "Item",
        cell: ({ row }) => (
          <Link asChild color="primary.300" textStyle="small-regular">
            <RouterLink
              to={RouteConstants.stock.item.generate({
                id: row.original.itemId,
              })}
            >
              {row.original.item.name}
            </RouterLink>
          </Link>
        ),
      },
      {
        accessorKey: "quantityBefore",
        header: "Books Said",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.500">
            {formatQty(row.original.quantityBefore)}
          </Text>
        ),
      },
      {
        accessorKey: "countedQuantity",
        header: "Counted",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.500" fontWeight="600">
            {formatQty(row.original.countedQuantity)}
          </Text>
        ),
      },
      {
        accessorKey: "quantityChange",
        header: "Difference",
        cell: ({ row }) => {
          const q = row.original.quantityChange;
          return (
            <Text
              textStyle="small-regular"
              fontWeight="600"
              color={q < 0 ? "red.500" : q > 0 ? "green.600" : "gray.400"}
            >
              {q > 0 ? "+" : ""}
              {formatQty(q)}
            </Text>
          );
        },
      },
      {
        accessorKey: "amount",
        header: "At Cost",
        cell: ({ row }) => (
          <TwoLines
            strong={false}
            top={formatMoney(row.original.amount)}
            bottom={`${formatMoney(row.original.unitCost)} each`}
          />
        ),
      },
    ],
    [formatMoney],
  );

  if (isLoading) return <SectionLoader h="60vh" />;
  if (!count) {
    return (
      <Text color="gray.400" py="10" textAlign="center">
        This stock count was not found.
      </Text>
    );
  }

  return (
    <Stack gap="6" maxW="60rem">
      <Box>
        <Button
          size="xs"
          variant="ghost"
          px="1"
          color="gray.400"
          onClick={() => navigate(RouteConstants.stock.counts.path)}
        >
          ← Stock counts
        </Button>
      </Box>
      <PageHeader
        title={count.adjustmentNumber}
        subtitle={`${formatDay(count.date)} · ${count.reason}`}
      />
      <ListCard>
        <Flex gap="8" mb="5" wrap="wrap">
          <Box>
            <Text fontSize="12px" color="gray.300">
              Written off (short)
            </Text>
            <Text fontSize="18px" fontWeight="700" color="red.500">
              {formatMoney(count.writtenOff)}
            </Text>
          </Box>
          <Box>
            <Text fontSize="12px" color="gray.300">
              Found over
            </Text>
            <Text fontSize="18px" fontWeight="700" color="green.600">
              {formatMoney(count.foundOver)}
            </Text>
          </Box>
        </Flex>
        <CustomTable data={count.lines} columns={columns} />
        {count.notes && (
          <Text fontSize="13px" color="gray.400" mt="4" whiteSpace="pre-wrap">
            {count.notes}
          </Text>
        )}
        <Text fontSize="12px" color="gray.300" mt="4">
          A count can't be edited. If it was wrong, count again: the new count
          sets the shelf right.
        </Text>
      </ListCard>
    </Stack>
  );
}
