import { Head } from "@/components/seo/head";
import { UserDashboardContainer } from "@/components/hoc";
import { EditPurchaseTemplate } from "../template/PurchaseFormTemplate";

export function EditPurchasePage() {
  return (
    <>
      <Head title="Edit Purchase" description="Stock bought" />
      <UserDashboardContainer py="1.5rem">
        <EditPurchaseTemplate />
      </UserDashboardContainer>
    </>
  );
}
