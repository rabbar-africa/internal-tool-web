import { Head } from "@/components/seo/head";
import { UserDashboardContainer } from "@/components/hoc";
import { CreateCountTemplate } from "../template/CountTemplates";

export function CreateCountPage() {
  return (
    <>
      <Head title="New Stock Count" description="Count the shelf" />
      <UserDashboardContainer py="1.5rem">
        <CreateCountTemplate />
      </UserDashboardContainer>
    </>
  );
}
