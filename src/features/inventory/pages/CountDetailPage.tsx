import { Head } from "@/components/seo/head";
import { UserDashboardContainer } from "@/components/hoc";
import { CountDetailTemplate } from "../template/CountTemplates";

export function CountDetailPage() {
  return (
    <>
      <Head title="Stock Count" description="A shelf count" />
      <UserDashboardContainer py="1.5rem">
        <CountDetailTemplate />
      </UserDashboardContainer>
    </>
  );
}
