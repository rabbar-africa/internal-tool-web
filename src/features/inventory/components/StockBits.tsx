import type { ReactNode } from "react";
import { Badge, Box, Stack, Text } from "@chakra-ui/react";
import { PlanFeatureNotice } from "@/features/billing/components/PlanLock";
import { usePlanAccess } from "@/features/billing/hooks/usePlanAccess";
import { usePermissions } from "@/hooks/usePermissions";

/** The white card a stock list sits in, like the other list pages. */
export function ListCard({ children }: { children: ReactNode }) {
  return (
    <Box
      pt={{ base: "1.25rem", md: "1.5rem" }}
      pb={{ base: "1.25rem", md: "2rem" }}
      bg="white"
      px={{ base: "0.75rem", md: "1rem" }}
      rounded=".625rem"
      shadow="sm"
      borderWidth="1px"
      borderColor="gray.75"
    >
      {children}
    </Box>
  );
}

/** Name over a grey second line: the first column of most stock tables. */
export function TwoLines({
  top,
  bottom,
  strong = true,
}: {
  top: ReactNode;
  bottom?: ReactNode;
  strong?: boolean;
}) {
  return (
    <Stack gap="0" maxW="18rem">
      <Text
        textStyle="small-regular"
        color="gray.500"
        fontWeight={strong ? "500" : "400"}
      >
        {top}
      </Text>
      {bottom ? (
        <Text fontSize="12px" color="gray.300">
          {bottom}
        </Text>
      ) : null}
    </Stack>
  );
}

export function LowStockBadge() {
  return (
    <Badge size="sm" bg="orange.50" color="orange.600">
      Low
    </Badge>
  );
}

/**
 * Whether this person may change stock: their role, and the plan. Reads
 * stay open below Premium, so a business that left it still sees its stock.
 */
export function useStockAccess() {
  const { has } = usePermissions();
  const { hasFeature } = usePlanAccess();
  const onPlan = hasFeature("inventory");
  return {
    onPlan,
    canCreate: onPlan && has("create:inventory"),
    canUpdate: onPlan && has("update:inventory"),
    canDelete: onPlan && has("delete:inventory"),
  };
}

/** Below Premium: what's here can be read, nothing new added. */
export function StockPlanNotice() {
  return <PlanFeatureNotice feature="inventory" />;
}
