import type { FormEvent, ReactNode } from "react";
import {
  Box,
  Button,
  Dialog,
  Flex,
  Portal,
  Stack,
  Text,
} from "@chakra-ui/react";

/** The frame every stock form opens in: title, fields, Cancel and Save. */
export function StockModal({
  open,
  onClose,
  title,
  subtitle,
  submitLabel,
  isSubmitting,
  submitDisabled,
  onSubmit,
  children,
  maxW = "520px",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  submitLabel: string;
  isSubmitting?: boolean;
  submitDisabled?: boolean;
  onSubmit: () => void | Promise<void>;
  children: ReactNode;
  maxW?: string;
}) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void onSubmit();
  };
  return (
    <Dialog.Root
      open={open}
      onOpenChange={({ open: o }) => {
        if (!o && !isSubmitting) onClose();
      }}
      placement="center"
      motionPreset="slide-in-bottom"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content maxW={maxW} mx="4">
            <Dialog.Header borderBottomWidth="1px" borderColor="gray.75" pb="4">
              <Box>
                <Dialog.Title fontSize="16px" fontWeight="600" color="gray.500">
                  {title}
                </Dialog.Title>
                {subtitle && (
                  <Text fontSize="13px" color="gray.300" mt="1">
                    {subtitle}
                  </Text>
                )}
              </Box>
            </Dialog.Header>
            <form onSubmit={handleSubmit}>
              <Dialog.Body py="5">
                <Stack gap="4">{children}</Stack>
              </Dialog.Body>
              <Dialog.Footer borderTopWidth="1px" borderColor="gray.75" pt="4">
                <Flex gap="3" justify="flex-end">
                  <Button
                    variant="outline"
                    onClick={onClose}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    loading={isSubmitting}
                    disabled={submitDisabled}
                  >
                    {submitLabel}
                  </Button>
                </Flex>
              </Dialog.Footer>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

/** A row of choices, one picked: "Job card · Invoice · Shop use". */
export function ChoiceRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <Box>
      <Text textStyle="tiny-semibold" color="gray.300" mb="2">
        {label}
      </Text>
      <Flex gap="2" wrap="wrap" role="radiogroup" aria-label={label}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Button
              key={o.value}
              size="sm"
              role="radio"
              aria-checked={on}
              variant={on ? "primary" : "outline"}
              onClick={() => onChange(o.value)}
            >
              {o.label}
            </Button>
          );
        })}
      </Flex>
    </Box>
  );
}
