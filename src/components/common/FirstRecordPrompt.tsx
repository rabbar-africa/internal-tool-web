import { Box } from "@chakra-ui/react";
import EmptyStateComponent from "@/components/common/EmptyState";
import { CARD_SHADOW, FAINT_EDGE } from "@/theme/surfaces";

/**
 * Takes the place of a list page's table while the business has none of that
 * record at all (not when a search or filter finds nothing): what the page is
 * for, and one button to make the first.
 */
export function FirstRecordPrompt({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  /** Left out when the user can't create one, or the plan's limit is hit. */
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Box
      bg="white"
      rounded="18px"
      borderWidth="1px"
      borderColor={FAINT_EDGE}
      boxShadow={CARD_SHADOW}
      px="4"
    >
      <EmptyStateComponent
        height="auto"
        py="12"
        title={title}
        description={description}
        descriptionProps={{ maxW: "28rem", color: "gray.400" }}
        buttonText={actionLabel}
        onPrimaryClick={onAction}
      />
    </Box>
  );
}
