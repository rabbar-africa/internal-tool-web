import { Head } from "@/components/seo/head";
import { UserDashboardContainer } from "@/components/hoc";
import { CountListTemplate } from "../template/CountTemplates";

export function CountListPage() {
  return (
    <>
      <Head title="Stock Counts" description="Shelf counts" />
      <UserDashboardContainer py="1.5rem">
        <CountListTemplate />
      </UserDashboardContainer>
    </>
  );
}
