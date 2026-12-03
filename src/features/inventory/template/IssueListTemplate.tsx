import { useState } from "react";
import { Button, Grid, Stack } from "@chakra-ui/react";
import { PageHeader } from "@/components/common/PageHeader";
import { CustomInput } from "@/components/input/CustomInput";
import { CustomSelect } from "@/components/input/CustomSelect";
import { useGetTechniciansQuery } from "@/features/technicians/api/query";
import { useUrlState } from "@/hooks/useUrlState";
import { IssueStockModal } from "../components/IssueStockModal";
import { IssuesTable } from "../components/IssuesTable";
import {
  ListCard,
  StockPlanNotice,
  useStockAccess,
} from "../components/StockBits";
import { StockTabs } from "../components/StockTabs";
import { technicianName } from "../utils/stock";

const FILTER_SCHEMA = {
  page: { defaultValue: 1 },
  from: { defaultValue: "" },
  to: { defaultValue: "" },
  where: { defaultValue: "" },
  technicianId: { defaultValue: "" },
};

const ALL = "__all__";
const WHERE_OPTIONS = [
  { value: ALL, label: "Everywhere" },
  { value: "shop", label: "Shop use only" },
];

/** Stock → Parts used: everything taken off the shelf, newest first. */
export function IssueListTemplate() {
  const access = useStockAccess();
  const [filters, setFilters] = useUrlState(FILTER_SCHEMA, { replace: true });
  const [issuing, setIssuing] = useState(false);
  const { data: techData } = useGetTechniciansQuery({ limit: 100 });
  const technicianOptions = [
    { value: ALL, label: "Anyone" },
    ...(techData?.data ?? []).map((t) => ({
      value: t.id,
      label: technicianName(t),
    })),
  ];

  return (
    <>
      <Stack gap="6">
        <PageHeader
          title="Stock"
          subtitle="Parts taken off the shelf, and what they cost"
          action={
            access.canCreate ? (
              <Button onClick={() => setIssuing(true)}>Take Parts</Button>
            ) : undefined
          }
        />
        <StockTabs active="issues" />
        {!access.onPlan && <StockPlanNotice />}

        <ListCard>
          <Grid
            templateColumns={{
              base: "1fr",
              sm: "1fr 1fr",
              xl: "repeat(4, 1fr)",
            }}
            alignItems="end"
            gap="3"
            mb="1.5rem"
          >
            <CustomInput
              label="From"
              type="date"
              value={filters.from}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFilters({ from: e.target.value, page: 1 })
              }
            />
            <CustomInput
              label="To"
              type="date"
              value={filters.to}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFilters({ to: e.target.value, page: 1 })
              }
            />
            <CustomSelect
              label="Used on"
              options={WHERE_OPTIONS}
              value={[filters.where || ALL]}
              onChange={(opt: { value: string[] }) => {
                const v = opt?.value?.[0] ?? ALL;
                setFilters({ where: v === ALL ? "" : v, page: 1 });
              }}
            />
            <CustomSelect
              label="Taken by"
              options={technicianOptions}
              value={[filters.technicianId || ALL]}
              onChange={(opt: { value: string[] }) => {
                const v = opt?.value?.[0] ?? ALL;
                setFilters({ technicianId: v === ALL ? "" : v, page: 1 });
              }}
            />
          </Grid>
          <IssuesTable
            filter={{
              ...(filters.from ? { from: filters.from } : {}),
              ...(filters.to ? { to: filters.to } : {}),
              ...(filters.where === "shop" ? { shopUse: "true" as const } : {}),
              ...(filters.technicianId
                ? { technicianId: filters.technicianId }
                : {}),
            }}
            page={filters.page}
            onPageChange={(page) => setFilters({ page })}
          />
        </ListCard>
      </Stack>
      <IssueStockModal open={issuing} onClose={() => setIssuing(false)} />
    </>
  );
}
