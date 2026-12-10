import { PlanLimitNotice } from "@/features/billing/components/PlanLock";
import { usePlanAccess } from "@/features/billing/hooks/usePlanAccess";
import { Box, Button, Flex, Stack, Text } from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { CustomTable } from "@/components/table";
import { PageHeader } from "@/components/common/PageHeader";
import { FirstRecordPrompt } from "@/components/common/FirstRecordPrompt";
import { ExportMenu } from "@/features/exports/components";
import { RouteConstants } from "@/shared/constants/routes";
import { usePermissions } from "@/hooks/usePermissions";
import { useJobCardList } from "../components/job-card-list/useJobCardList";
import { DeleteJobCardDialog } from "../components/DeleteJobCardDialog";
import {
  JOB_CARD_CSV_HEADERS,
  jobCardColumns,
} from "../components/job-card-list/columns";
import { JobCardFilters } from "../components/job-card-list/JobCardFilters";

export function JobCardListTemplate() {
  const navigate = useNavigate();
  const { isAtLimit } = usePlanAccess();
  // A button the role can't use isn't shown (QA bug #10).
  const { can, canCreate } = usePermissions();
  // The money column follows the `finance` view rule; the API nulls it too.
  const columns = can("finance")
    ? jobCardColumns
    : jobCardColumns.filter((column) => column.id !== "invoicedTotal");
  const {
    jobCards,
    meta,
    isLoading,
    isFetching,
    csvData,

    filters,
    setFilters,
    searchInput,
    setSearchInput,
    handleSearchCommit,

    tableActions,
    navigateToDetail,

    pendingDelete,
    closeDelete,
  } = useJobCardList();

  // None at all, not just none matching a search or filter.
  const nothingYet =
    !isLoading &&
    meta?.total === 0 &&
    filters.page === 1 &&
    !filters.search &&
    !filters.status &&
    !filters.technicianId;

  return (
    <>
      <Stack gap="6">
        <PageHeader
          title="Job Cards"
          subtitle="Track every repair job from intake to delivery"
          action={
            <Flex gap="2" wrap="wrap">
              <ExportMenu
                data={csvData}
                filename="job-cards"
                headers={JOB_CARD_CSV_HEADERS}
                module="job_cards"
              />
              {canCreate("job_cards") && (
                <Button
                  disabled={isAtLimit("jobCards")}
                  onClick={() => navigate(RouteConstants.jobCards.create.path)}
                >
                  New Job Card
                </Button>
              )}
            </Flex>
          }
        />

        <PlanLimitNotice limit="jobCards" />

        {nothingYet ? (
          <FirstRecordPrompt
            title="No job cards yet"
            description="Open a job card when a vehicle comes in: what the customer reported, who's working on it, and when it's promised. Invoice it from the job card when the work is done."
            actionLabel={
              canCreate("job_cards") && !isAtLimit("jobCards")
                ? "Open your first job card"
                : undefined
            }
            onAction={() => navigate(RouteConstants.jobCards.create.path)}
          />
        ) : (
          <Box
            pt={{ base: "1.25rem", md: "2rem" }}
            pb={{ base: "1.25rem", md: "2rem" }}
            bg="white"
            px={{ base: "0.75rem", md: "1rem" }}
            rounded=".625rem"
            shadow="sm"
            borderWidth="1px"
            borderColor="gray.75"
          >
            <Flex justify="space-between" align="center" mb="1rem">
              <Box>
                <Text
                  textStyle={{ base: "default-bold", md: "large-bold" }}
                  color="gray.500"
                >
                  All Job Cards
                </Text>
                <Text textStyle="small-regular" color="gray.300">
                  Click a row to view the full job card
                </Text>
              </Box>
            </Flex>

            <JobCardFilters
              searchInput={searchInput}
              onSearchInputChange={setSearchInput}
              onSearchCommit={handleSearchCommit}
              status={filters.status}
              onStatusChange={(val) => setFilters({ status: val, page: 1 })}
              technicianId={filters.technicianId}
              onTechnicianChange={(val) =>
                setFilters({ technicianId: val, page: 1 })
              }
              isLoading={isFetching}
            />

            <Box overflowX="auto" minW={0}>
              <CustomTable
                stickyHeader
                data={jobCards}
                columns={columns}
                loading={isLoading}
                enableActions
                actions={tableActions}
                onRowClick={(row) => navigateToDetail(row.original)}
                pagination={{
                  pageIndex: filters.page - 1,
                  pageSize: filters.limit,
                }}
                setPagination={({ pageIndex }) =>
                  setFilters({ page: pageIndex + 1 })
                }
                pageCount={meta?.totalPages ?? 1}
                totalItems={meta?.total}
                hasNextPage={filters.page < (meta?.totalPages ?? 1)}
                hasPrevPage={filters.page > 1}
              />
            </Box>
          </Box>
        )}
      </Stack>

      <DeleteJobCardDialog
        target={pendingDelete}
        onClose={closeDelete}
        onDeleted={closeDelete}
      />
    </>
  );
}
