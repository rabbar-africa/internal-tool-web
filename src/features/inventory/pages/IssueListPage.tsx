import { Head } from "@/components/seo/head";
import { UserDashboardContainer } from "@/components/hoc";
import { IssueListTemplate } from "../template/IssueListTemplate";

export function IssueListPage() {
  return (
    <>
      <Head title="Parts Used" description="Parts taken off the shelf" />
      <UserDashboardContainer py="1.5rem">
        <IssueListTemplate />
      </UserDashboardContainer>
    </>
  );
}
