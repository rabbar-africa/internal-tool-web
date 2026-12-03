import { Flex, Link } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { RouteConstants } from "@/shared/constants/routes";

const TABS = [
  { value: "stock", label: "On the Shelf", to: RouteConstants.stock.base.path },
  {
    value: "purchases",
    label: "Purchases",
    to: RouteConstants.stock.purchases.path,
  },
  {
    value: "issues",
    label: "Parts Used",
    to: RouteConstants.stock.issues.path,
  },
  {
    value: "counts",
    label: "Stock Counts",
    to: RouteConstants.stock.counts.path,
  },
] as const;

export type StockTab = (typeof TABS)[number]["value"];

/** Stock → each list is its own page, so a tab is a link. */
export function StockTabs({ active }: { active: StockTab }) {
  return (
    <Flex
      gap="1"
      // The line under the tabs is a shadow, not a border, so the active
      // tab's underline sits on it without spilling out: a spill made the
      // row scrollable up and down and showed a scrollbar.
      boxShadow="inset 0 -1px 0 {colors.gray.75}"
      role="tablist"
      aria-label="Stock"
      // Swipes sideways on a narrow phone, with no scrollbar showing.
      overflowX="auto"
      overflowY="hidden"
      css={{
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
      }}
    >
      {TABS.map((tab) => {
        const isActive = tab.value === active;
        return (
          <Link
            key={tab.value}
            asChild
            role="tab"
            aria-selected={isActive}
            px="3"
            py="2"
            fontSize="14px"
            whiteSpace="nowrap"
            fontWeight={isActive ? "600" : "500"}
            color={isActive ? "primary.300" : "gray.300"}
            borderBottomWidth="2px"
            borderColor={isActive ? "primary.300" : "transparent"}
            _hover={{ color: "primary.300", textDecoration: "none" }}
            focusRing="none"
            _focusVisible={{
              outline: "2px solid",
              outlineColor: "primary.300",
              outlineOffset: "-2px",
            }}
          >
            <RouterLink to={tab.to}>{tab.label}</RouterLink>
          </Link>
        );
      })}
    </Flex>
  );
}
