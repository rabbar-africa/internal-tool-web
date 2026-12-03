import { Head } from "@/components/seo/head";
import { UserDashboardContainer } from "@/components/hoc";
import { PurchaseDetailTemplate } from "../template/PurchaseDetailTemplate";

export function PurchaseDetailPage() {
  return (
    <>
      <Head title="Stock Purchase" description="Stock bought" />
      <UserDashboardContainer py="1.5rem">
        <PurchaseDetailTemplate />
      </UserDashboardContainer>
    </>
  );
}
