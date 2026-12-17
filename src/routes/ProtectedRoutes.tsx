// import SectionLoader from '@/components/common/SectionLoader';
// import SectionLoader from '@/components/common/SectionLoader';
import SectionLoader from "@/components/common/SectionLoader";
import {
  useGetCurrentSubscriptionQuery,
  useGetCurrentUserQuery,
} from "@/features/auth/api";
import { forgetUser } from "@/lib/analytics";
import { RouteConstants } from "@/shared/constants/routes";
import { getToken, removeToken } from "@/utils/persistToken";
import { Navigate, Outlet, useLocation } from "react-router-dom";

export default function ProtectedRoutes() {
  const location = useLocation();
  const token = getToken();

  const isAuthenticated = Boolean(token?.accessToken);

  const { isLoading, isSuccess, isError } = useGetCurrentUserQuery({
    enabled: isAuthenticated,
  });

  // An unverified email doesn't keep anyone out: the app shows a banner,
  // and the API asks for it only before a few actions (VerifyEmailBanner).
  const { isLoading: isSubscriptionLoading } = useGetCurrentSubscriptionQuery({
    enabled: isAuthenticated && isSuccess,
  });
  if (!isAuthenticated) {
    return (
      <Navigate
        to={RouteConstants.auth.login.path}
        state={{ from: location }}
        replace
      />
    );
  }

  if (isLoading) {
    return <SectionLoader h={"100vh"} />;
  }

  if (isError) {
    removeToken();
    forgetUser();

    return (
      <Navigate
        to={RouteConstants.auth.login.path}
        state={{ from: location }}
        replace
      />
    );
  }

  if (isSuccess) {
    // Wait for the plan, so locks don't flash open while it loads. Nobody is
    // locked out over a subscription: an expired, cancelled or inactive one
    // falls back to the free Starter plan, whose limits the API enforces.
    if (isSubscriptionLoading) {
      return <SectionLoader h={"100vh"} />;
    }

    return <Outlet />;
  }

  return <SectionLoader h={"100vh"} />;
}
