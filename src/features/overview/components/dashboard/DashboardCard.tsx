import { REPLAY_SAFE } from "@/lib/analytics";
import { Box, Flex, type BoxProps } from "@chakra-ui/react";
import type { ReactNode } from "react";
import { CARD_SHADOW, FAINT_EDGE } from "@/theme/surfaces";

interface DashboardCardProps extends BoxProps {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}

/**
 * Subtle, consistent surface for every dashboard panel — the faintest edge,
 * a soft shadow, generous padding. Keeps all cards visually in one family.
 */
export function DashboardCard({
  title,
  subtitle,
  action,
  children,
  ...rest
}: DashboardCardProps) {
  return (
    <Box
      bg="white"
      rounded="xl"
      borderWidth="1px"
      borderColor={FAINT_EDGE}
      boxShadow={CARD_SHADOW}
      p={{ base: "4", md: "5" }}
      overflow="hidden"
      minW="0"
      {...rest}
    >
      {(title || action) && (
        <Flex justify="space-between" align="flex-start" gap="3" mb="4">
          <Box minW="0" className={REPLAY_SAFE}>
            {title && (
              <Box
                as="h3"
                fontSize="14px"
                fontWeight="600"
                color="gray.500"
                lineHeight="1.3"
              >
                {title}
              </Box>
            )}
            {subtitle && (
              <Box as="p" fontSize="12px" color="gray.300" mt="0.5">
                {subtitle}
              </Box>
            )}
          </Box>
          {action}
        </Flex>
      )}
      {children}
    </Box>
  );
}
