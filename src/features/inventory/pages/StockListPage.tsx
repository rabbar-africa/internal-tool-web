import { Head } from "@/components/seo/head";
import { UserDashboardContainer } from "@/components/hoc";
import { StockListTemplate } from "../template/StockListTemplate";

export function StockListPage() {
  return (
    <>
      <Head title="Stock" description="Parts on the shelf" />
      <UserDashboardContainer py="1.5rem">
        <StockListTemplate />
      </UserDashboardContainer>
    </>
  );
}
