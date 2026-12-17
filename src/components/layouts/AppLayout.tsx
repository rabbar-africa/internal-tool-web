import { Box, Drawer, Flex, Portal, Stack } from "@chakra-ui/react";
import { Suspense, useState, type ReactNode } from "react";
import { UserDashboardContainer } from "../hoc";
import { Sidebar } from "./SideBar";
import { NavBar } from "./NavBar";
import SectionLoader from "../common/SectionLoader";
import { BillingBanner } from "@/features/billing/components/BillingBanner";
import { BusinessDeletionBanner } from "@/features/settings/components/delete-business/BusinessDeletionBanner";
import { AppAnalytics } from "@/lib/analytics/AppAnalytics";
import { VerifyEmailBanner } from "@/features/auth/components/VerifyEmailBanner";

export function AppLayout({ children }: { children: ReactNode }) {
  const [isMobileNavOpen, setMobileNavOpen] = useState(false);
  const [isCollapsed, setCollapsed] = useState(false);

  return (
    <Box height="100dvh" display="flex" flexDirection="column" bg="#F7F7F7">
      <AppAnalytics />
      <Flex flex="1" overflow="hidden">
        {/* Desktop sidebar — hidden on mobile */}
        <Box display={{ base: "none", lg: "block" }}>
          <Sidebar
            isCollapsed={isCollapsed}
            onToggleCollapse={() => setCollapsed((c) => !c)}
          />
        </Box>

        <Stack gap={0} flex="1" minHeight={0} minWidth={0} position="relative">
          <NavBar onMenuToggle={() => setMobileNavOpen(true)} />
          <BusinessDeletionBanner />
          <VerifyEmailBanner />
          <BillingBanner />
          <Box flex="1" overflow="auto" overscrollBehavior="contain">
            <UserDashboardContainer pb={"2rem"} pt={"1.75rem"}>
              <Suspense fallback={<SectionLoader />}>{children}</Suspense>
            </UserDashboardContainer>
          </Box>
        </Stack>
      </Flex>

      {/* Mobile drawer sidebar */}
      <Drawer.Root
        open={isMobileNavOpen}
        onOpenChange={(e) => setMobileNavOpen(e.open)}
        placement="start"
      >
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content p={0} bg="#293885" maxW="240px" w="240px">
              <Drawer.Body p={0}>
                <Sidebar mobile onNavigate={() => setMobileNavOpen(false)} />
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </Box>
  );
}
