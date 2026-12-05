import { LogoLoader } from "@/components/elements/loader/Loader";
import { openCookieSettings } from "@/lib/consent";
import { pixelEnabled } from "@/lib/meta-pixel";
import { Box, Flex, Stack, Text, chakra } from "@chakra-ui/react";
import type { ReactNode } from "react";
import { Suspense } from "react";
import whiteLogo from "@/assets/white-logo.png";

/**
 * Proof points on the brand panel. Kept in step with the marketing site's
 * hero (rabbar.africa) so signing in feels like the same product the visitor
 * just read about.
 */
const HIGHLIGHTS = [
  "A digital job card for every job, with the profit on it when it's done",
  "Invoices and receipts from a single WhatsApp message",
  "Branded vehicle inspection reports and paperwork expiry tracking",
];

/** The pill badge from the marketing hero, reused in both breakpoints. */
function ProductBadge() {
  return (
    <Flex
      display="inline-flex"
      align="center"
      gap="2"
      rounded="full"
      borderWidth="1px"
      borderColor="whiteAlpha.300"
      bg="whiteAlpha.100"
      px="3"
      py="1"
    >
      <Text fontSize="13px" fontWeight="600" color="secondary.300">
        Rabbar Africa
      </Text>
      <Text fontSize="13px" color="whiteAlpha.700">
        Job cards, invoices and inspection reports
      </Text>
    </Flex>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Flex
      minH="100vh"
      direction={{ base: "column", lg: "row" }}
      // Navy ground so the mobile sheet has something branded to sit on, and
      // any overscroll past the form reads as brand rather than blank white.
      bg="primary.500"
    >
      {/* ── Brand panel — desktop ──────────────────────────────────────── */}
      <Flex
        display={{ base: "none", lg: "flex" }}
        direction="column"
        justify="space-between"
        w="42%"
        maxW="34rem"
        position="relative"
        overflow="hidden"
        px="3.5rem"
        py="3rem"
      >
        <Box
          aria-hidden="true"
          position="absolute"
          top="-10rem"
          right="-12rem"
          w="32rem"
          h="32rem"
          rounded="full"
          bg="secondary.300"
          opacity={0.12}
          filter="blur(90px)"
          pointerEvents="none"
        />

        <Box position="relative">
          <chakra.img
            src={whiteLogo}
            alt="Rabbar Africa"
            h="1.75rem"
            w="auto"
            objectFit="contain"
          />
        </Box>

        <Box position="relative">
          <Box mb="1.75rem">
            <ProductBadge />
          </Box>

          <Text
            as="h2"
            fontSize="2.125rem"
            lineHeight="1.15"
            fontWeight="700"
            letterSpacing="-0.02em"
            color="white"
          >
            Run every job on a job card.{" "}
            <Text as="span" color="secondary.300">
              Get paid on WhatsApp.
            </Text>
          </Text>

          <Stack gap="3.5" mt="2.25rem">
            {HIGHLIGHTS.map((point) => (
              <Flex key={point} gap="3" align="flex-start">
                <Box
                  flexShrink={0}
                  mt="0.5rem"
                  w="6px"
                  h="6px"
                  rounded="2px"
                  bg="secondary.300"
                />
                <Text
                  fontSize="0.9375rem"
                  lineHeight="1.55"
                  color="whiteAlpha.800"
                >
                  {point}
                </Text>
              </Flex>
            ))}
          </Stack>
        </Box>

        <Flex position="relative" gap="4" align="center">
          <Text fontSize="12px" color="whiteAlpha.600">
            © {new Date().getFullYear()} Rabbar Africa
          </Text>
          {pixelEnabled() && (
            <chakra.button
              type="button"
              fontSize="12px"
              color="whiteAlpha.600"
              _hover={{ color: "white" }}
              onClick={openCookieSettings}
            >
              Cookie settings
            </chakra.button>
          )}
        </Flex>
      </Flex>

      {/* ── Brand header — mobile and tablet ───────────────────────────── */}
      <Box
        display={{ base: "block", lg: "none" }}
        position="relative"
        overflow="hidden"
        px="1.5rem"
        pt="2.75rem"
        pb="3.25rem"
      >
        <Box
          aria-hidden="true"
          position="absolute"
          top="-9rem"
          right="-9rem"
          w="20rem"
          h="20rem"
          rounded="full"
          bg="secondary.300"
          opacity={0.14}
          filter="blur(70px)"
          pointerEvents="none"
        />

        <Box position="relative">
          <chakra.img
            src={whiteLogo}
            alt="Rabbar Africa"
            h="1.5rem"
            w="auto"
            objectFit="contain"
          />

          <Text
            as="h2"
            mt="1.5rem"
            fontSize={{ base: "1.5rem", sm: "1.75rem" }}
            lineHeight="1.2"
            fontWeight="700"
            letterSpacing="-0.02em"
            color="white"
            maxW="22rem"
          >
            Run every job on a job card.{" "}
            <Text as="span" color="secondary.300">
              Get paid on WhatsApp.
            </Text>
          </Text>

          <Box mt="1.25rem">
            <ProductBadge />
          </Box>
        </Box>
      </Box>

      {/* ── Form column ────────────────────────────────────────────────── */}
      <Flex
        flex="1"
        direction="column"
        align="center"
        justify={{ base: "flex-start", lg: "center" }}
        bg="white"
        // On mobile the form is a sheet lifted over the navy header; on
        // desktop it is simply the right-hand column.
        roundedTop={{ base: "1.5rem", lg: "0" }}
        mt={{ base: "-1.5rem", lg: "0" }}
        position="relative"
        // Steps slide in horizontally; clip so a mid-animation step can't
        // widen the page and make it wobble sideways on phones. `clip`, not
        // `hidden`, so this doesn't become a scroll container.
        overflowX="clip"
        px={{ base: "1.25rem", md: "2.5rem" }}
        pt={{ base: "2.5rem", lg: "3rem" }}
        pb={{ base: "3rem", lg: "3rem" }}
      >
        <Suspense fallback={<LogoLoader text="Loading..." />}>
          {children}
        </Suspense>
      </Flex>
    </Flex>
  );
}
