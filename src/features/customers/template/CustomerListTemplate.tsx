import { PlanLimitNotice } from "@/features/billing/components/PlanLock";
import { usePlanAccess } from "@/features/billing/hooks/usePlanAccess";
import { usePermissions } from "@/hooks/usePermissions";
import { Box, Button, Flex, Stack, Text } from "@chakra-ui/react";
import { CustomSelect } from "@/components/input/CustomSelect";
import { type ColumnDef } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CustomTable, type TableAction } from "@/components/table";
import { SearchInput } from "@/components/input/SearchInput";
import { MAX_LENGTH } from "@/shared/constants/input-limits";
import { PageHeader } from "@/components/common/PageHeader";
import { FirstRecordPrompt } from "@/components/common/FirstRecordPrompt";
import { ExportMenu } from "@/features/exports/components";
import { RouteConstants } from "@/shared/constants/routes";
import { useGetAllCustomersQuery } from "@/features/customers/api/query";
import { useUrlState } from "@/hooks/useUrlState";
import Status from "@/components/common/Status";
import { EditCustomerModal } from "@/features/customers/components/customer-list/EditCustomerModal";
import type { ICustomer } from "@/shared/interface/customer";
import { formatPhoneDisplay } from "@/shared/constants/whatsapp";

const STAGE_BADGE: Record<string, { bg: string; color: string }> = {
  CUSTOMER: { bg: "blue.50", color: "blue.600" },
  LEAD: { bg: "orange.50", color: "orange.600" },
};

const columns: ColumnDef<ICustomer>[] = [
  {
    accessorKey: "displayName",
    header: "Name",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500" fontWeight="500">
        {getValue() as string}
      </Text>
    ),
  },
  {
    accessorKey: "phone",
    header: "Phone",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500">
        {formatPhoneDisplay(getValue() as string | null) || "—"}
      </Text>
    ),
  },
  {
    accessorKey: "email",
    header: "Email",
    cell: ({ getValue }) => (
      <Text textStyle="small-regular" color="gray.500">
        {(getValue() as string | null) ?? "—"}
      </Text>
    ),
  },

  {
    accessorKey: "stage",
    header: "Stage",
    cell: ({ getValue }) => {
      const stage = getValue() as string;
      const styles = STAGE_BADGE[stage] ?? {
        bg: "gray.100",
        color: "gray.500",
      };
      return (
        <Box
          display="inline-flex"
          bg={styles.bg}
          px="10px"
          py="4px"
          rounded="md"
          alignItems="center"
        >
          <Text
            fontSize="12px"
            fontWeight="500"
            color={styles.color}
            textTransform="capitalize"
          >
            {stage?.toLowerCase()}
          </Text>
        </Box>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ getValue }) => {
      const status = getValue() as string;

      return <Status name={status} />;
    },
  },
];

const CSV_HEADERS = {
  displayName: "Name",
  phone: "Phone",
  email: "Email",
  company: "Company",
  stage: "Stage",
  status: "Status",
} as const;

const STATUS_OPTIONS = [
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
];

const FILTER_SCHEMA = {
  page: { defaultValue: 1 },
  limit: { defaultValue: 20 },
  search: { defaultValue: "" },
  status: { defaultValue: "" },
  stage: { defaultValue: "" },
};

export function CustomerListTemplate() {
  const navigate = useNavigate();
  const { isAtLimit } = usePlanAccess();
  // Buttons a role can't use aren't shown (QA bug #10): the API refuses them.
  const { canCreate, canUpdate } = usePermissions();
  const mayEdit = canUpdate("clients");
  const [filters, setFilters] = useUrlState(FILTER_SCHEMA, { replace: true });
  const [searchInput, setSearchInput] = useState(filters.search);
  const [editCustomer, setEditCustomer] = useState<ICustomer | null>(null);

  const tableActions = useMemo<TableAction<ICustomer>[]>(
    () => [
      {
        label: "View",
        value: "view",
        onClick: (customer) =>
          navigate(
            RouteConstants.customers.detail.generate({ id: customer.id }),
          ),
      },
      {
        label: "Edit",
        value: "edit",
        hidden: () => !mayEdit,
        onClick: (customer) => setEditCustomer(customer),
      },
    ],
    [navigate, mayEdit],
  );

  const { data, isLoading } = useGetAllCustomersQuery({
    page: filters.page,
    limit: filters.limit,
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.stage ? { stage: filters.stage } : {}),
  });

  const customers = data?.data ?? [];
  const meta = data?.meta;
  // None at all, not just none matching a search or filter.
  const nothingYet =
    !isLoading &&
    meta?.total === 0 &&
    filters.page === 1 &&
    !filters.search &&
    !filters.status &&
    !filters.stage;

  const csvData = customers.map((c) => ({
    displayName: c.displayName,
    phone: c.phone ?? "",
    email: c.email ?? "",
    company: c.company ?? "",
    stage: c.stage,
    status: c.status,
  }));

  return (
    <>
      <Stack gap="6">
        <PageHeader
          title="Customers"
          subtitle="Manage your customer database"
          action={
            <Flex gap="2">
              <ExportMenu
                data={csvData}
                filename="customers"
                headers={CSV_HEADERS}
                module="customers"
              />
              {canCreate("clients") && (
                <Button
                  disabled={isAtLimit("customers")}
                  onClick={() => navigate(RouteConstants.customers.create.path)}
                >
                  Add Customer
                </Button>
              )}
            </Flex>
          }
        />

        <PlanLimitNotice limit="customers" />

        {nothingYet ? (
          <FirstRecordPrompt
            title="No customers yet"
            description="Keep each customer's details and vehicles in one place, so their job cards, invoices and payments all link back to them."
            actionLabel={
              canCreate("clients") && !isAtLimit("customers")
                ? "Add your first customer"
                : undefined
            }
            onAction={() => navigate(RouteConstants.customers.create.path)}
          />
        ) : (
          <Box
            pt="2rem"
            pb="2rem"
            bg="white"
            px="1rem"
            rounded=".625rem"
            shadow="sm"
            borderWidth="1px"
            borderColor="gray.75"
          >
            <Flex
              justifyContent="flex-start"
              alignItems="center"
              mb="1.5rem"
              gap="3"
              direction={{ base: "column", md: "row" }}
            >
              <CustomSelect
                placeholder="All Status"
                options={STATUS_OPTIONS}
                value={filters.status ? [filters.status] : undefined}
                onChange={(opt: { value: string[] }) => {
                  setFilters({ status: opt?.value?.[0] ?? "", page: 1 });
                }}
                rootProps={{ size: "sm" }}
                controlProps={{ w: "140px" }}
              />

              <SearchInput
                maxLength={MAX_LENGTH.search}
                placeholder="Search by name, phone or plate number"
                value={searchInput}
                onChange={setSearchInput}
                onSearch={(val) => setFilters({ search: val, page: 1 })}
                debounceMs={400}
                loading={isLoading}
                width={{ base: "100%", md: "21rem" }}
              />
            </Flex>

            <Box overflowX="auto" minW={0}>
              <CustomTable
                data={customers || []}
                columns={columns}
                loading={isLoading}
                enableActions
                actions={tableActions}
                onRowClick={(row) =>
                  navigate(
                    RouteConstants.customers.detail.generate({
                      id: row.original.id,
                    }),
                  )
                }
                tableScrollAreaProps={{ maxW: { base: "xl", lg: "7xl" } }}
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

      {editCustomer && (
        <EditCustomerModal
          open={Boolean(editCustomer)}
          onClose={() => setEditCustomer(null)}
          customer={editCustomer}
        />
      )}
    </>
  );
}
