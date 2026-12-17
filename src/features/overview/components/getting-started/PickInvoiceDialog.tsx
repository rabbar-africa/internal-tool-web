import { REPLAY_SAFE } from "@/lib/analytics";
import {
  Box,
  Button,
  Dialog,
  Flex,
  Portal,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { useFormatMoney } from "@/hooks/useFormatMoney";
import { formatDate } from "@/hooks/useFormatDate";
import { RouteConstants } from "@/shared/constants/routes";
import { FAINT_DIVIDER } from "@/theme/surfaces";
import type { PayableInvoice } from "./useGettingStarted";

/**
 * "Record a payment" with several invoices still owed: which one is the
 * customer paying? Picking one opens the payment form on it, the amount due
 * filled in.
 */
export function PickInvoiceDialog({
  open,
  invoices,
  onClose,
}: {
  open: boolean;
  invoices: PayableInvoice[];
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { formatMoney } = useFormatMoney();

  return (
    <Dialog.Root
      open={open}
      onOpenChange={({ open }) => {
        if (!open) onClose();
      }}
      placement="center"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content maxW="480px" mx="4">
            <Dialog.Header>
              <Stack gap="1" className={REPLAY_SAFE}>
                <Dialog.Title>
                  <Text textStyle="large-bold" color="gray.500">
                    Which invoice is being paid?
                  </Text>
                </Dialog.Title>
                <Text textStyle="small-regular" color="gray.400">
                  Invoices still owed money.
                </Text>
              </Stack>
            </Dialog.Header>
            <Dialog.Body px="0" py="0">
              <Stack
                as="ul"
                listStyleType="none"
                gap="0"
                maxH="min(24rem, 60vh)"
                overflowY="auto"
                borderTopWidth="1px"
                borderColor={FAINT_DIVIDER}
              >
                {invoices.map((invoice) => (
                  <Box as="li" key={invoice.id}>
                    <Flex
                      as="button"
                      w="full"
                      textAlign="left"
                      align="center"
                      justify="space-between"
                      gap="4"
                      px="6"
                      py="3"
                      borderBottomWidth="1px"
                      borderColor={FAINT_DIVIDER}
                      _hover={{ bg: "gray.50" }}
                      _focusVisible={{
                        outline: "2px solid",
                        outlineColor: "primary.300",
                        outlineOffset: "-2px",
                      }}
                      onClick={() => {
                        onClose();
                        navigate(
                          `${RouteConstants.payments.create.path}?invoiceId=${invoice.id}`,
                        );
                      }}
                    >
                      <Box minW="0">
                        <Text fontSize="14px" fontWeight="600" color="gray.500">
                          {invoice.invoiceNumber}
                        </Text>
                        <Text fontSize="12px" color="gray.300" truncate>
                          {invoice.customerName || "No customer name"}
                          {invoice.dueDate
                            ? ` · Due ${formatDate(invoice.dueDate)}`
                            : ""}
                        </Text>
                      </Box>
                      <Box textAlign="right" flexShrink={0}>
                        <Text
                          fontSize="14px"
                          fontWeight="600"
                          color="gray.500"
                          fontVariantNumeric="tabular-nums"
                        >
                          {formatMoney(invoice.balance)}
                        </Text>
                        <Text fontSize="12px" color="gray.300">
                          due
                        </Text>
                      </Box>
                    </Flex>
                  </Box>
                ))}
              </Stack>
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
