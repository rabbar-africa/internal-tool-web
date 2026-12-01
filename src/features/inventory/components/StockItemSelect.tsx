import { useMemo, useState } from "react";
import { SearchCombobox } from "@/components/input/SearchCombobox";
import type { StockItem, StockItemRef } from "@/shared/interface/inventory";
import { useStockItemsQuery } from "../api/query";
import { formatQty } from "../utils/stock";

/** An item already chosen: a full stock item, or just its name (an edit). */
export type ChosenItem = StockItemRef & Partial<StockItem>;

/**
 * Picks one of the business's tracked items, searched by name or part
 * number, each showing what's on the shelf.
 */
export function StockItemSelect({
  label = "Item",
  value,
  onChange,
  error,
  disabled,
  /** Keeps an already chosen item listed whatever the search. */
  selected,
}: {
  label?: string;
  value: string;
  onChange: (id: string, item?: ChosenItem) => void;
  error?: string;
  disabled?: boolean;
  selected?: ChosenItem | null;
}) {
  const [search, setSearch] = useState("");
  const { data, isFetching } = useStockItemsQuery({
    limit: 20,
    ...(search ? { search } : {}),
  });
  const items = useMemo<ChosenItem[]>(() => {
    const list: ChosenItem[] = data?.data ?? [];
    if (selected && !list.some((i) => i.id === selected.id)) {
      return [selected, ...list];
    }
    return list;
  }, [data?.data, selected]);

  const options = items.map((item) => ({
    value: item.id,
    label: item.partNumber ? `${item.name} (${item.partNumber})` : item.name,
    subLabel:
      item.quantityOnHand == null
        ? undefined
        : `${formatQty(item.quantityOnHand)} on the shelf`,
  }));

  return (
    <SearchCombobox
      label={label}
      required
      placeholder="Search by name or part number..."
      options={options}
      value={value || undefined}
      onChange={(id) =>
        onChange(
          id,
          items.find((i) => i.id === id),
        )
      }
      onSearchChange={setSearch}
      searchDebounceMs={300}
      serverSearch
      isLoading={isFetching}
      disabled={disabled}
      error={error}
      emptyText="No item kept in stock matches. Turn on stock tracking for it first."
    />
  );
}
