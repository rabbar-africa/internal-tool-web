import { useState } from "react";
import { Box, Button, Flex, IconButton, Stack, Text } from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { XIcon } from "@/assets/custom";
import { CheckLine } from "@/assets/custom/LineIcons";
import { REPLAY_SAFE, track } from "@/lib/analytics";
import { CARD_SHADOW, FAINT_DIVIDER, FAINT_EDGE } from "@/theme/surfaces";
import {
  useGettingStarted,
  type GettingStartedStep,
} from "./useGettingStarted";
import { PickInvoiceDialog } from "./PickInvoiceDialog";

/**
 * Top of the dashboard for a new business: the few things that get it from
 * signed up to a first invoice, each a button to the form that does it. A step
 * ticks itself once the record exists.
 */
export function GettingStartedCard() {
  const { show, steps, doneCount, nextKey, payable, dismiss } =
    useGettingStarted();
  const [picking, setPicking] = useState(false);
  if (!show) return null;

  const percent = (doneCount / steps.length) * 100;

  return (
    <Box
      className={REPLAY_SAFE}
      bg="white"
      rounded="18px"
      borderWidth="1px"
      borderColor={FAINT_EDGE}
      boxShadow={CARD_SHADOW}
      overflow="hidden"
      aria-labelledby="getting-started-title"
      as="section"
    >
      <Flex
        align="flex-start"
        justify="space-between"
        gap="4"
        px={{ base: "4", md: "6" }}
        pt={{ base: "4", md: "5" }}
        pb="4"
      >
        <Box minW="0">
          <Text
            id="getting-started-title"
            fontSize="16px"
            fontWeight="600"
            color="gray.500"
          >
            Get started
          </Text>
          <Text fontSize="13px" color="gray.300" mt="0.5">
            A few steps to your first invoice. Each one ticks itself off when
            it&apos;s done.
          </Text>
          <Flex align="center" gap="3" mt="3">
            <Box
              w={{ base: "8rem", md: "12rem" }}
              h="6px"
              rounded="full"
              bg="gray.50"
              overflow="hidden"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={steps.length}
              aria-valuenow={doneCount}
              aria-label="Steps done"
            >
              <Box
                h="full"
                w={`${percent}%`}
                bg="primary.300"
                rounded="full"
                transition="width 0.4s ease"
              />
            </Box>
            <Text
              fontSize="12px"
              color="gray.400"
              fontVariantNumeric="tabular-nums"
            >
              {doneCount} of {steps.length} done
            </Text>
          </Flex>
        </Box>
        <IconButton
          aria-label="Hide Get started"
          title="Hide"
          variant="ghost"
          size="sm"
          color="gray.500"
          onClick={() => {
            track("getting_started_closed", {
              done: doneCount,
              total: steps.length,
            });
            dismiss();
          }}
          flexShrink={0}
        >
          <XIcon boxSize="4" />
        </IconButton>
      </Flex>

      <Stack gap="0" as="ol" listStyleType="none">
        {steps.map((step, index) => (
          <StepRow
            key={step.key}
            step={step}
            number={index + 1}
            isNext={step.key === nextKey}
            onPick={() => setPicking(true)}
          />
        ))}
      </Stack>

      <PickInvoiceDialog
        open={picking}
        invoices={payable}
        onClose={() => setPicking(false)}
      />
    </Box>
  );
}

function StepRow({
  step,
  number,
  isNext,
  onPick,
}: {
  step: GettingStartedStep;
  number: number;
  isNext: boolean;
  onPick: () => void;
}) {
  const navigate = useNavigate();
  // Greyed out until it can be done (no invoice to pay yet), with why below.
  const waiting = !step.to && !step.pick;
  return (
    <Flex
      as="li"
      align={{ base: "flex-start", sm: "center" }}
      direction={{ base: "column", sm: "row" }}
      gap="3"
      px={{ base: "4", md: "6" }}
      py="3.5"
      borderTopWidth="1px"
      borderColor={FAINT_DIVIDER}
      // The step to do next, faintly tinted with the primary blue.
      bg={isNext ? "rgba(1, 48, 100, 0.03)" : undefined}
    >
      <Flex align="flex-start" gap="3" flex="1" minW="0">
        <Flex
          align="center"
          justify="center"
          boxSize="6"
          rounded="full"
          flexShrink={0}
          mt="0.5"
          fontSize="12px"
          fontWeight="600"
          bg={step.done ? "primary.300" : "white"}
          color={step.done ? "white" : isNext ? "primary.300" : "gray.300"}
          borderWidth={step.done ? "0" : "1.5px"}
          borderColor={isNext ? "primary.300" : "gray.100"}
          aria-hidden
        >
          {step.done ? <CheckLine boxSize="3.5" /> : number}
        </Flex>
        <Box minW="0">
          <Text
            fontSize="14px"
            fontWeight={isNext ? "600" : "500"}
            color={step.done ? "gray.300" : "gray.500"}
            textDecoration={step.done ? "line-through" : undefined}
          >
            {step.title}
            {step.done && (
              <Box as="span" srOnly>
                {" "}
                (done)
              </Box>
            )}
          </Text>
          {!step.done && (
            <Text fontSize="12px" color="gray.300" mt="0.5">
              {waiting && step.waitingFor ? step.waitingFor : step.description}
            </Text>
          )}
        </Box>
      </Flex>
      {!step.done && (
        <Button
          size="sm"
          variant={isNext && !waiting ? undefined : "outline"}
          disabled={waiting}
          onClick={() => {
            track("getting_started_step_clicked", { step: step.key });
            if (step.to) navigate(step.to);
            else if (step.pick) onPick();
          }}
          flexShrink={0}
          ml={{ base: "9", sm: "0" }}
        >
          {step.actionLabel}
        </Button>
      )}
    </Flex>
  );
}
