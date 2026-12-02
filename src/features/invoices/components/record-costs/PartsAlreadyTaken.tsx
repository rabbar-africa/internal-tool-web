import { useState } from "react";
import { Box, Button, Flex, Stack, Text } from "@chakra-ui/react";
import { useFormatMoney } from "@/hooks/useFormatMoney";
import { formatDate } from "@/hooks/useFormatDate";
import type { StockIssue } from "@/shared/interface/inventory";
import { ReturnStockModal } from "@/features/inventory/components/IssueChangeModals";
import { formatQty } from "@/features/inventory/utils/stock";
import { FAINT_DIVIDER } from "@/theme/surfaces";

/**
 * Parts already taken off the shelf for this invoice, above the form's new
 * ones, so nobody takes the same part twice. Each can go back on the shelf:
 * an issue is never deleted, so "removing" one is returning it, and its cost
 * comes off the invoice.
 */
export function PartsAlreadyTaken({
  issues,
  canReturn,
}: {
  /** Still out (issued less returned); fully returned ones are left out. */
  issues: StockIssue[];
  canReturn: boolean;
}) {
  const { formatMoney } = useFormatMoney();
  const [returning, setReturning] = useState<StockIssue | null>(null);

  if (issues.length === 0) return null;

  return (
    <Box mb="5">
      <Text fontSize="12px" fontWeight="600" color="gray.400" mb="2">
        Already taken for this invoice
      </Text>
      <Stack
        gap="0"
        borderWidth="1px"
        borderColor={FAINT_DIVIDER}
        rounded="lg"
        overflow="hidden"
      >
        {issues.map((issue, index) => (
          <Flex
            key={issue.id}
            align={{ base: "flex-start", sm: "center" }}
            justify="space-between"
            direction={{ base: "column", sm: "row" }}
            gap="3"
            px="4"
            py="3"
            borderTopWidth={index === 0 ? "0" : "1px"}
            borderColor={FAINT_DIVIDER}
          >
            <Box minW="0">
              <Text fontSize="14px" fontWeight="500" color="gray.500">
                {formatQty(issue.netQuantity)} × {issue.item.name}
              </Text>
              <Text fontSize="12px" color="gray.300">
                For {issue.invoiceLineItem?.name ?? "other costs"} ·{" "}
                {formatDate(issue.date)}
                {issue.returnedQuantity > 0
                  ? ` · ${formatQty(issue.returnedQuantity)} already returned`
                  : ""}
              </Text>
            </Box>
            <Flex align="center" gap="3" flexShrink={0}>
              <Text
                fontSize="14px"
                fontWeight="600"
                color="gray.500"
                fontVariantNumeric="tabular-nums"
              >
                {formatMoney(issue.netAmount)}
              </Text>
              {canReturn && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setReturning(issue)}
                >
                  Return to shelf
                </Button>
              )}
            </Flex>
          </Flex>
        ))}
      </Stack>

      <ReturnStockModal issue={returning} onClose={() => setReturning(null)} />
    </Box>
  );
}
