import { useMemo, useState } from "react";
import { Box, Button, Flex, Grid, Link, Stack, Text } from "@chakra-ui/react";
import { type ColumnDef } from "@tanstack/react-table";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import ConsentDialog from "@/components/common/ConsentDialog";
import { PageHeader } from "@/components/common/PageHeader";
import SectionLoader from "@/components/common/SectionLoader";
import { CustomTable } from "@/components/table";
import { useFormatMoney } from "@/hooks/useFormatMoney";
import { useLeaveDeletedRecord } from "@/hooks/useLeaveDeletedRecord";
import { RouteConstants } from "@/shared/constants/routes";
import { PAYMENT_MODE_LABELS } from "@/shared/interface/expense";
import type { StockPurchaseLine } from "@/shared/interface/inventory";
import {
  useDeleteStockPurchaseMutation,
  useStockPurchaseQuery,
} from "../api/query";
import { ListCard, TwoLines, useStockAccess } from "../components/StockBits";
import { formatDay, formatQty } from "../utils/stock";

function Fact({
  label,
  value,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  /** A quieter second line, e.g. the bank under an account's name. */
  sub?: React.ReactNode;
}) {
  return (
    <Box minW="0">
      <Text fontSize="12px" color="gray.300">
        {label}
      </Text>
      <Text fontSize="14px" color="gray.500" fontWeight="500" lineClamp={2}>
        {value || "—"}
      </Text>
      {sub && (
        <Text fontSize="12px" color="gray.300" mt="0.5" truncate>
          {sub}
        </Text>
      )}
    </Box>
  );
}

/** "Zenith Bank ••6789": the line under an account's name. Cash has none. */
const bankLine = (account: {
  type?: string | null;
  bankName?: string | null;
  accountNumber?: string | null;
}) => {
  if (account.type === "CASH") return undefined;
  const last4 = account.accountNumber?.slice(-4);
  return (
    [account.bankName, last4 ? `••${last4}` : ""].filter(Boolean).join(" ") ||
    undefined
  );
};

export function PurchaseDetailTemplate() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { formatMoney } = useFormatMoney();
  const access = useStockAccess();
  useLeaveDeletedRecord(id, RouteConstants.stock.purchases.path);
  const { data, isLoading } = useStockPurchaseQuery(id);
  const purchase = data?.data;
  const [confirming, setConfirming] = useState(false);
  const { mutateAsync: remove, isPending: isDeleting } =
    useDeleteStockPurchaseMutation();

  const columns = useMemo<ColumnDef<StockPurchaseLine>[]>(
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
        accessorKey: "quantity",
        header: "How Many",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.500">
            {formatQty(row.original.quantity)}
          </Text>
        ),
      },
      {
        accessorKey: "unitCost",
        header: "Price of One",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.500">
            {formatMoney(row.original.unitCost)}
          </Text>
        ),
      },
      {
        accessorKey: "amount",
        header: "Paid",
        cell: ({ row }) => (
          <Text textStyle="small-regular" color="gray.500" fontWeight="600">
            {formatMoney(row.original.amount)}
          </Text>
        ),
      },
      {
        accessorKey: "costAmount",
        header: "Into Stock At",
        cell: ({ row }) => (
          <TwoLines
            strong={false}
            top={formatMoney(row.original.costAmount)}
            bottom={
              row.original.quantity
                ? `${formatMoney(row.original.costAmount / row.original.quantity)} each`
                : undefined
            }
          />
        ),
      },
    ],
    [formatMoney],
  );

  if (isLoading) return <SectionLoader h="60vh" />;
  if (!purchase) {
    return (
      <Text color="gray.400" py="10" textAlign="center">
        This purchase was not found.
      </Text>
    );
  }

  return (
    <>
      <Stack gap="6" maxW="64rem">
        <Box>
          <Button
            size="xs"
            variant="ghost"
            px="1"
            color="gray.400"
            onClick={() => navigate(RouteConstants.stock.purchases.path)}
          >
            ← Purchases
          </Button>
        </Box>
        <PageHeader
          title={purchase.purchaseNumber}
          subtitle={`${formatDay(purchase.date)}${purchase.vendorName ? ` · ${purchase.vendorName}` : ""}`}
          action={
            <Flex gap="2">
              {access.canDelete && (
                <Button variant="outline" onClick={() => setConfirming(true)}>
                  Delete
                </Button>
              )}
              {access.canUpdate && (
                <Button
                  onClick={() =>
                    navigate(RouteConstants.stock.purchaseEdit.generate({ id }))
                  }
                >
                  Edit
                </Button>
              )}
            </Flex>
          }
        />

        <ListCard>
          <Grid
            templateColumns={{ base: "1fr 1fr", md: "repeat(4, 1fr)" }}
            gap="5"
            mb="6"
          >
            <Fact label="Paid" value={formatMoney(purchase.amount)} />
            <Fact
              label="Into stock at"
              value={formatMoney(purchase.stockValue)}
            />
            <Fact
              label="Paid from"
              value={purchase.paidThroughAccount?.accountName ?? null}
              sub={
                purchase.paidThroughAccount &&
                bankLine(purchase.paidThroughAccount)
              }
            />
            <Fact
              label="How it was paid"
              value={
                purchase.paymentMode
                  ? PAYMENT_MODE_LABELS[purchase.paymentMode]
                  : null
              }
            />
            {purchase.tax && (
              <Fact
                label={`${purchase.tax.name ?? "VAT"} (${purchase.tax.percent}%)`}
                value={`${formatMoney(purchase.tax.amount)}${purchase.tax.claimable ? ", to claim back" : ", not claimed"}`}
              />
            )}
            {purchase.fileUrl && (
              <Fact
                label="Receipt"
                value={
                  <Link
                    href={purchase.fileUrl}
                    target="_blank"
                    color="primary.300"
                  >
                    {purchase.fileName ?? "View file"}
                  </Link>
                }
              />
            )}
          </Grid>
          <CustomTable data={purchase.lines} columns={columns} />
          {purchase.notes && (
            <Text fontSize="13px" color="gray.400" mt="4" whiteSpace="pre-wrap">
              {purchase.notes}
            </Text>
          )}
          <Text fontSize="12px" color="gray.300" mt="4">
            Money out of the account, but not a cost: each part becomes a cost
            when it's used, at the item's average.
          </Text>
        </ListCard>
      </Stack>

      <ConsentDialog
        open={confirming}
        onOpenChange={({ open }) => {
          if (!open) setConfirming(false);
        }}
        heading={`Delete ${purchase.purchaseNumber}?`}
        note="The stock it brought in leaves the shelf, and every part of these items used since is re-costed. It's refused if that would leave less than nothing on the shelf."
        confirmText="Delete"
        cancelText="Keep it"
        isLoading={isDeleting}
        handleSubmit={async () => {
          await remove(purchase.id);
          setConfirming(false);
          navigate(RouteConstants.stock.purchases.path, { replace: true });
        }}
      />
    </>
  );
}
