import { useEffect, useState } from "react";
import { Box, Button, Dialog, Flex, Portal, Text } from "@chakra-ui/react";
import { useQueryClient } from "@tanstack/react-query";
import { WarningCircle } from "@/assets/custom/WarningCircle";
import { UserDashboardContainer } from "@/components/hoc";
import { customQueryKey } from "@/shared/constants/query-keys";
import { useGetCurrentUserQuery } from "../api";
import { onEmailVerificationRequest } from "../utils/email-verification";
import { VerifyEmailStep } from "./signup/VerifyEmailStep";

/**
 * On every page while the signed-in person's email is unverified. They can
 * work as normal; only a few actions (emailing documents, inviting the team,
 * exporting) wait for it, and those open the same dialog when refused.
 */
export function VerifyEmailBanner() {
  const { data: user } = useGetCurrentUserQuery();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  useEffect(() => onEmailVerificationRequest(() => setOpen(true)), []);

  if (!user || user.isEmailVerified !== false) return null;

  const onVerified = () => {
    setOpen(false);
    void queryClient.invalidateQueries({
      queryKey: [customQueryKey.user.getMe],
    });
  };

  return (
    <>
      <Box
        as="section"
        role="status"
        aria-live="polite"
        bg="warning.50"
        borderBottomWidth="1px"
        borderColor="warning.100"
        py="3"
        flexShrink={0}
      >
        <UserDashboardContainer>
          <Flex
            direction={{ base: "column", md: "row" }}
            align={{ base: "stretch", md: "center" }}
            gap={{ base: "3", md: "5" }}
          >
            <Flex gap="3" align="flex-start" flex="1" minW={0}>
              <WarningCircle
                boxSize="1.25rem"
                color="warning.500"
                mt="0.125rem"
                flexShrink={0}
                aria-hidden="true"
              />
              <Box>
                <Text fontSize="0.9375rem" fontWeight="600" color="gray.500">
                  Verify your email
                </Text>
                <Text fontSize="0.8125rem" color="gray.400" mt="0.5">
                  We sent a 6-digit code to {user.email}. You need it to email
                  documents, invite your team and export data.
                </Text>
              </Box>
            </Flex>

            <Button
              size="sm"
              variant="outline"
              bg="white"
              flexShrink={0}
              onClick={() => setOpen(true)}
            >
              Verify now
            </Button>
          </Flex>
        </UserDashboardContainer>
      </Box>

      <Dialog.Root
        placement="center"
        open={open}
        onOpenChange={(e) => setOpen(e.open)}
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content maxW="30rem" p={{ base: "1.5rem", md: "2.5rem" }}>
              <Dialog.Body p={0}>
                {/* Mounted only while open, so the resend timer starts then. */}
                {open && (
                  <VerifyEmailStep
                    email={user.email}
                    onCompleted={onVerified}
                  />
                )}
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
}
