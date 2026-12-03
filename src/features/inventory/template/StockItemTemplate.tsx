import { useMemo, useState } from "react";
import { Box, Button, Flex, Grid, Link, Stack, Text } from "@chakra-ui/react";
import { type ColumnDef } from "@tanstack/react-table";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { CustomTable } from "@/components/table";
import { PageHeader } from "@/components/common/PageHeader";
import SectionLoader from "@/components/common/SectionLoader";
import { StatCell, StatStrip } from "@/components/common/StatStrip";
import { CustomInput } from "@/components/input/CustomInput";
import { useFormatMoney } from "@/hooks/useFormatMoney";
import { useUrlState } from "@/hooks/useUrlState";
import { RouteConstants } from "@/shared/constants/routes";
import type { StockMovement } from "@/shared/interface/inventory";
import { useStockLedgerQuery } from "../api/query";
import { IssueStockModal } from "../components/IssueStockModal";
import { IssuesTable } from "../components/IssuesTable";
import { OpeningStockModal } from "../components/OpeningStockModal";
import {
  ListCard,
  LowStockBadge,
  StockPlanNotice,
  useStockAccess,
} from "../components/StockBits";
import { TrackItemModal } from "../components/TrackItemModal";
import {
  MOVEMENT_LABELS,
  formatDay,
  formatQty,
  movementSource,
  qtyWithUnit,
} from "../utils/stock";

const RANGE_SCHEMA = {
  from: { defaultValue: "" },
  to: { defaultValue: "" },
};

/** Where a ledger row came from, linked when it has a page. */
function SourceCell({ m }: { m: StockMovement }) {
  const label = movementSource(m);
  const to = m.purchase
    ? RouteConstants.stock.purchaseDetail.generate({ id: m.purchase.id })
    : m.adjustment
      ? RouteConstants.stock.countDetail.generate({ id: m.adjustment.id })
      : m.issue?.invoice
        ? RouteConstants.invoices.detail.generate({ id: m.issue.invoice.id })
        : m.issue?.jobCard
          ? RouteConstants.jobCards.detail.generate({ id: m.issue.jobCard.id })
          : null;
  return (
    <Stack gap="0">
      <Text textStyle="small-regular" color="gray.500" fontWeight="500">
        {MOVEMENT_LABELS[m.type]}
      </Text>
      {label &&
        (to ? (
          <Link asChild fontSize="12px" color="primary.300">
            <RouterLink to={to}>{label}</RouterLink>
          </Link>
        ) : (
          <Text fontSize="12px" color="gray.300">
            {label}
          </Text>
        ))}
      {m.note && (
        <Text fontSize="12px" color="gray.300">
          {m.note}
        </Text>
      )}
    </Stack>
  );
}

export function StockItemTemplate() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { formatMoney } = useFormatMoney();
  const access = useStockAccess();
  const [range, setRange] = useUrlState(RANGE_SCHEMA, { replace: true });
  const [modal, setModal] = useState<"issue" | "opening" | "settings" | null>(
    null,
  );

  const { data, isLoading } = useStockLedgerQuery(id, {
    ...(range.from ? { from: range.from } : {}),
    ...(range.to ? { to: range.to } : {}),
  });
  const ledger = data?.data;
  const item = ledger?.item;

  // Newest first, like every other list; the brought-forward row goes last.
  const rows = useMemo(
    () => [...(ledger?.movements ?? [])].reverse(),
    [ledger?.movements],
  );

  const columns = useMemo<ColumnDef<StockMovement>[]>(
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
        id: "what",
        header: "What",
        cell: ({ row }) => <SourceCell m={row.original} />,
      },
      {
        accessorKey: "quantity",
        header: "In / Out",
        cell: ({ row }) => {
          const q = row.original.quantity;
          return (
            <Text
              textStyle="small-regular"
              fontWeight="600"
              color={q < 0 ? "red.500" : "green.600"}
            >
              {q > 0 ? "+" : ""}
              {formatQty(q)}
            </Text>
          );
        },
      },
      {
        accessorKey: "unitCost",
        header: "Cost Each",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.500">
            {formatMoney(row.original.unitCost)}
          </Text>
        ),
      },
      {
        accessorKey: "value",
        header: "Value",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.500">
            {formatMoney(row.original.value)}
          </Text>
        ),
      },
      {
        id: "after",
        header: "On the Shelf After",
        cell: ({ row }) => (
          <Stack gap="0">
            <Text textStyle="small-regular" color="gray.500" fontWeight="500">
              {formatQty(row.original.quantityAfter)}
            </Text>
            <Text fontSize="12px" color="gray.300">
              avg {formatMoney(row.original.averageAfter)}
            </Text>
          </Stack>
        ),
      },
    ],
    [formatMoney],
  );

  if (isLoading && !ledger) return <SectionLoader h="60vh" />;
  if (!item) {
    return (
      <Text color="gray.400" py="10" textAlign="center">
        This item isn't kept in stock.
      </Text>
    );
  }

  return (
    <>
      <Stack gap="6">
        <Box>
          <Button
            size="xs"
            variant="ghost"
            px="1"
            color="gray.400"
            onClick={() => navigate(RouteConstants.stock.base.path)}
          >
            ← Stock
          </Button>
        </Box>
        <PageHeader
          title={item.name}
          subtitle={
            [item.partNumber, item.trackInventory ? null : "No longer tracked"]
              .filter(Boolean)
              .join(" · ") || "Every movement on and off the shelf"
          }
          action={
            access.canCreate ? (
              <Flex gap="2" wrap="wrap">
                <Button variant="outline" onClick={() => setModal("settings")}>
                  Settings
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    navigate(
                      `${RouteConstants.stock.countCreate.path}?itemId=${item.id}`,
                    )
                  }
                >
                  Count
                </Button>
                <Button variant="outline" onClick={() => setModal("issue")}>
                  Take Parts
                </Button>
                <Button
                  onClick={() =>
                    navigate(
                      `${RouteConstants.stock.purchaseCreate.path}?itemId=${item.id}`,
                    )
                  }
                >
                  Buy More
                </Button>
              </Flex>
            ) : undefined
          }
        />
        {!access.onPlan && <StockPlanNotice />}

        <StatStrip>
          <StatCell
            dot="primary.300"
            label="On the shelf"
            value={
              <Flex as="span" align="center" gap="2">
                {qtyWithUnit(item.quantityOnHand, item.unit)}
                {item.lowStock && <LowStockBadge />}
              </Flex>
            }
            note={
              item.reorderLevel != null
                ? `Reorder at ${formatQty(item.reorderLevel)}`
                : "No reorder level set"
            }
          />
          <StatCell
            dot="blue.400"
            label="Average cost"
            value={formatMoney(item.averageCost)}
            note="What one costs you, on average"
          />
          <StatCell
            dot="green.400"
            label="Value"
            value={formatMoney(item.value)}
            note={item.rate ? `Sells at ${formatMoney(item.rate)}` : undefined}
          />
        </StatStrip>

        <ListCard>
          <Flex
            mb="1.25rem"
            gap="3"
            align={{ base: "stretch", md: "flex-end" }}
            direction={{ base: "column", md: "row" }}
          >
            <Box flex="1">
              <Text fontWeight="600" color="gray.500" fontSize="15px">
                History
              </Text>
              <Text fontSize="12px" color="gray.300">
                Every purchase, part used, return and count, with what was left
                after it
              </Text>
            </Box>
            <Grid templateColumns="1fr 1fr" gap="3" w={{ md: "22rem" }}>
              <CustomInput
                label="From"
                type="date"
                value={range.from}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setRange({ from: e.target.value })
                }
              />
              <CustomInput
                label="To"
                type="date"
                value={range.to}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setRange({ to: e.target.value })
                }
              />
            </Grid>
          </Flex>

          <CustomTable data={rows} columns={columns} loading={isLoading} />

          {ledger?.broughtForward && (
            <Flex
              justify="space-between"
              px="3"
              py="3"
              mt="2"
              bg="gray.25"
              rounded="md"
              fontSize="13px"
              color="gray.400"
            >
              <Text>Brought forward from before {formatDay(range.from)}</Text>
              <Text fontWeight="600" color="gray.500">
                {formatQty(ledger.broughtForward.quantity)} at{" "}
                {formatMoney(ledger.broughtForward.averageCost)} ={" "}
                {formatMoney(ledger.broughtForward.value)}
              </Text>
            </Flex>
          )}
          {access.canCreate && (
            <Button
              size="xs"
              variant="ghost"
              mt="3"
              color="gray.400"
              onClick={() => setModal("opening")}
            >
              Set opening stock
            </Button>
          )}
        </ListCard>

        <ListCard>
          <Text fontWeight="600" color="gray.500" fontSize="15px" mb="1">
            Parts taken
          </Text>
          <Text fontSize="12px" color="gray.300" mb="4">
            Return what wasn't used, or fix a mistake
          </Text>
          <IssuesTable
            filter={{ itemId: item.id }}
            showItem={false}
            pageSize={10}
          />
        </ListCard>
      </Stack>

      <IssueStockModal
        open={modal === "issue"}
        item={item}
        onClose={() => setModal(null)}
      />
      <OpeningStockModal
        open={modal === "opening"}
        item={item}
        onClose={() => setModal(null)}
      />
      <TrackItemModal
        open={modal === "settings"}
        item={item}
        onClose={() => setModal(null)}
      />
    </>
  );
}
