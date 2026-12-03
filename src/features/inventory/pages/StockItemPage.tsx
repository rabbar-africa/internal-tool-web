import { Head } from "@/components/seo/head";
import { UserDashboardContainer } from "@/components/hoc";
import { StockItemTemplate } from "../template/StockItemTemplate";

export function StockItemPage() {
  return (
    <>
      <Head title="Stock Item" description="One item's stock history" />
      <UserDashboardContainer py="1.5rem">
        <StockItemTemplate />
      </UserDashboardContainer>
    </>
  );
}
