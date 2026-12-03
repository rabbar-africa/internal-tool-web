import { Head } from "@/components/seo/head";
import { UserDashboardContainer } from "@/components/hoc";
import { PurchaseListTemplate } from "../template/PurchaseListTemplate";

export function PurchaseListPage() {
  return (
    <>
      <Head
        title="Stock Purchases"
        description="What was bought for the shelf"
      />
      <UserDashboardContainer py="1.5rem">
        <PurchaseListTemplate />
      </UserDashboardContainer>
    </>
  );
}
