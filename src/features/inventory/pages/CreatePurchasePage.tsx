import { Head } from "@/components/seo/head";
import { UserDashboardContainer } from "@/components/hoc";
import { CreatePurchaseTemplate } from "../template/PurchaseFormTemplate";

export function CreatePurchasePage() {
  return (
    <>
      <Head title="Record Purchase" description="Stock bought" />
      <UserDashboardContainer py="1.5rem">
        <CreatePurchaseTemplate />
      </UserDashboardContainer>
    </>
  );
}
