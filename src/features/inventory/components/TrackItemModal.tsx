import { useEffect, useMemo, useState } from "react";
import { Box, Button, Text } from "@chakra-ui/react";
import { CustomInput } from "@/components/input/CustomInput";
import { CustomNumberInput } from "@/components/input/CustomNumberInput";
import { SearchCombobox } from "@/components/input/SearchCombobox";
import { useGetItemsQuery } from "@/features/items/api/query";
import type { StockItem } from "@/shared/interface/inventory";
import { useSetItemTrackingMutation } from "../api/query";
import { MAX_LENGTH, TOO_LONG } from "@/shared/constants/input-limits";
import { formatQty } from "../utils/stock";
import { StockModal } from "./StockModal";

interface ProductRow {
  id: string;
  name: string;
  organizationId: string | null;
  trackInventory?: boolean;
}

/**
 * Starts keeping an item in stock, or changes a tracked item's reorder level
 * and part number (and stops tracking it once the shelf is empty).
 *
 * Only a business's own product can be tracked: a shared catalog item gets
 * the business's own copy first, and the answer is that copy.
 */
export function TrackItemModal({
  open,
  onClose,
  item,
  preset,
  onTracked,
}: {
  open: boolean;
  onClose: () => void;
  /** A tracked item to change; left out, the form picks one to start. */
  item?: StockItem | null;
  /** Start tracking this product (from Items & Services): no picker. */
  preset?: { id: string; name: string } | null;
  onTracked?: (item: StockItem) => void;
}) {
  const isSettings = Boolean(item);
  const [itemId, setItemId] = useState("");
  const [search, setSearch] = useState("");
  const [reorderLevel, setReorderLevel] = useState("");
  const [partNumber, setPartNumber] = useState("");
  const [error, setError] = useState<string>();
  const { mutateAsync, isPending } = useSetItemTrackingMutation();

  useEffect(() => {
    if (!open) return;
    setItemId("");
    setSearch("");
    setError(undefined);
    setReorderLevel(
      item?.reorderLevel != null ? String(item.reorderLevel) : "",
    );
    setPartNumber(item?.partNumber ?? "");
  }, [open, item]);

  const { data, isFetching } = useGetItemsQuery(
    { limit: 20, productType: "PRODUCT", ...(search ? { search } : {}) },
    { enabled: open && !isSettings && !preset },
  );
  const options = useMemo(
    () =>
      ((data?.data ?? []) as ProductRow[])
        .filter((p) => !p.trackInventory)
        .map((p) => ({
          value: p.id,
          label: p.name,
          subLabel: p.organizationId ? undefined : "From the shared catalog",
        })),
    [data?.data],
  );

  const details = {
    reorderLevel: reorderLevel === "" ? null : Number(reorderLevel),
    partNumber: partNumber.trim() || null,
  };

  const partNumberError =
    partNumber.trim().length > MAX_LENGTH.partNumber
      ? TOO_LONG({ max: MAX_LENGTH.partNumber })
      : undefined;

  const save = async () => {
    if (partNumberError) return;
    const id = item?.id ?? preset?.id ?? itemId;
    if (!id) {
      setError("Choose the item");
      return;
    }
    const res = await mutateAsync({
      itemId: id,
      payload: { trackInventory: true, ...details },
    });
    onTracked?.(res.data);
    onClose();
  };

  const stop = async () => {
    if (!item) return;
    await mutateAsync({
      itemId: item.id,
      payload: { trackInventory: false },
    });
    onClose();
  };

  const onShelf = item?.quantityOnHand ?? 0;

  return (
    <StockModal
      open={open}
      onClose={onClose}
      title={
        isSettings ? `Stock settings: ${item?.name}` : "Keep an item in stock"
      }
      subtitle={
        isSettings
          ? undefined
          : "Pick a product you sell. Services have no stock. Then record what you buy, or what's already on the shelf."
      }
      submitLabel={isSettings ? "Save" : "Start tracking"}
      isSubmitting={isPending}
      onSubmit={save}
    >
      {preset && !isSettings && (
        <Text fontSize="14px" color="gray.500" fontWeight="600">
          {preset.name}
        </Text>
      )}
      {!isSettings && !preset && (
        <SearchCombobox
          label="Product"
          required
          placeholder="Search your products..."
          options={options}
          value={itemId || undefined}
          onChange={(id) => {
            setItemId(id);
            setError(undefined);
          }}
          onSearchChange={setSearch}
          searchDebounceMs={300}
          serverSearch
          isLoading={isFetching}
          error={error}
          emptyText="No product that isn't tracked already. Add it under Items & Services first."
        />
      )}
      <CustomNumberInput
        label="Reorder level (optional)"
        precision={3}
        min={0}
        allowNegative={false}
        placeholder="e.g. 4"
        value={reorderLevel}
        onValueChange={(raw: string) => setReorderLevel(raw)}
        helperText="Shown as low stock at or below this many"
      />
      <CustomInput
        label="Part number (optional)"
        value={partNumber}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setPartNumber(e.target.value)
        }
        placeholder="e.g. BP-2231"
        maxLength={MAX_LENGTH.partNumber}
        error={partNumberError}
      />
      {isSettings && (
        <Box borderTopWidth="1px" borderColor="gray.75" pt="4">
          <Text fontSize="13px" color="gray.400" mb="2">
            {onShelf === 0
              ? "Nothing is on the shelf, so you can stop keeping this item in stock. Its history stays."
              : `${formatQty(onShelf)} are on the shelf by the books. To stop tracking, count it to zero first (a stock count).`}
          </Text>
          <Button
            size="sm"
            variant="outline"
            disabled={onShelf !== 0 || isPending}
            onClick={stop}
          >
            Stop tracking
          </Button>
        </Box>
      )}
    </StockModal>
  );
}
