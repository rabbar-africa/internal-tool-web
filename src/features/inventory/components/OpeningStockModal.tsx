import { useEffect, useState } from "react";
import { Grid } from "@chakra-ui/react";
import { CustomInput } from "@/components/input/CustomInput";
import { CustomNumberInput } from "@/components/input/CustomNumberInput";
import type { StockItem } from "@/shared/interface/inventory";
import { todayIso } from "@/utils/date-of-birth";
import { useSetOpeningStockMutation } from "../api/query";
import { StockItemSelect } from "./StockItemSelect";
import { StockModal } from "./StockModal";

/**
 * What was already on the shelf the day the business started with Rabbar.
 * No money moves. One per item: saving again replaces it, 0 removes it.
 */
export function OpeningStockModal({
  open,
  onClose,
  item,
}: {
  open: boolean;
  onClose: () => void;
  /** Fixed item (from its page); left out, the form picks one. */
  item?: StockItem | null;
}) {
  const [itemId, setItemId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [date, setDate] = useState(todayIso());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { mutateAsync, isPending } = useSetOpeningStockMutation();

  useEffect(() => {
    if (!open) return;
    setItemId(item?.id ?? "");
    setQuantity("");
    setUnitCost(item?.purchaseRate ? String(item.purchaseRate) : "");
    setDate(todayIso());
    setErrors({});
  }, [open, item]);

  const save = async () => {
    const next: Record<string, string> = {};
    if (!itemId) next.itemId = "Choose the item";
    if (quantity === "") next.quantity = "Enter how many are on the shelf";
    if (unitCost === "") next.unitCost = "Enter what one cost you";
    setErrors(next);
    if (Object.keys(next).length) return;
    await mutateAsync({
      date,
      lines: [
        { itemId, quantity: Number(quantity), unitCost: Number(unitCost) },
      ],
    });
    onClose();
  };

  return (
    <StockModal
      open={open}
      onClose={onClose}
      title="Opening stock"
      subtitle="What was already on the shelf when you started. No money moves, and nothing is counted as a cost until it's used. Saving again replaces it; 0 removes it."
      submitLabel="Save opening stock"
      isSubmitting={isPending}
      onSubmit={save}
    >
      {!item && (
        <StockItemSelect
          value={itemId}
          onChange={(id) => setItemId(id)}
          error={errors.itemId}
        />
      )}
      <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
        <CustomNumberInput
          label="On the shelf"
          required
          precision={3}
          min={0}
          allowNegative={false}
          value={quantity}
          onValueChange={(raw: string) => setQuantity(raw)}
          error={errors.quantity}
        />
        <CustomNumberInput
          label="Cost of one (₦)"
          required
          precision={2}
          min={0}
          allowNegative={false}
          value={unitCost}
          onValueChange={(raw: string) => setUnitCost(raw)}
          error={errors.unitCost}
          helperText="What you paid for one"
        />
      </Grid>
      <CustomInput
        label="As of"
        type="date"
        max={todayIso()}
        value={date}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setDate(e.target.value)
        }
      />
    </StockModal>
  );
}
