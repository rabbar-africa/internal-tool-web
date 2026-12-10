import { Flex, Text } from "@chakra-ui/react";
import { InfoIcon } from "@/assets/custom";

interface NameChangeNoteProps {
  /** The name the form loaded with. */
  initial: { firstName: string; lastName: string; displayName: string };
  current: { firstName: string; lastName: string; displayName: string };
}

/**
 * Shown on the customer edit forms once the name is changed: job cards follow
 * the customer, but invoices and other documents already issued keep the name
 * they were issued to (a tax invoice names who was billed). The API does both;
 * this only says so before they save.
 */
export function NameChangeNote({ initial, current }: NameChangeNoteProps) {
  const changed = (["firstName", "lastName", "displayName"] as const).some(
    (field) => current[field].trim() !== initial[field].trim(),
  );
  if (!changed) return null;

  return (
    <Flex
      gap="2.5"
      align="flex-start"
      bg="primary.50"
      rounded="lg"
      px="4"
      py="3"
    >
      <InfoIcon boxSize="4" color="primary.300" flexShrink={0} mt="0.5" />
      <Text textStyle="small-regular" color="gray.500">
        Their job cards will show the new name. Invoices, quotes, receipts and
        credit notes already made keep the name they were issued with, so your
        records match what the customer received. New ones will use the new
        name.
      </Text>
    </Flex>
  );
}
