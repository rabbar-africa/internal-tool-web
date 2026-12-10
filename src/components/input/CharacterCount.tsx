import { Text } from "@chakra-ui/react";

/** Shown once the text reaches this share of its limit. */
const SHOW_FROM = 0.8;

/**
 * "180/200" under a field, once its text nears the limit, so the stop at the
 * limit doesn't come as a surprise. Nothing for an uncontrolled field, whose
 * text isn't known here.
 */
export function CharacterCount({
  value,
  max,
}: {
  value: unknown;
  max: number | undefined;
}) {
  if (!max || typeof value !== "string") return null;
  const count = value.length;
  if (count < max * SHOW_FROM) return null;
  return (
    <Text
      mt=".25rem"
      ml="auto"
      pl="2"
      fontSize=".625rem"
      color={count >= max ? "error.300" : "gray.300"}
      fontVariantNumeric="tabular-nums"
      flexShrink={0}
      aria-live="polite"
    >
      {count.toLocaleString()}/{max.toLocaleString()}
    </Text>
  );
}
