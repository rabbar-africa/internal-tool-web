import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  useGetCurrentSubscriptionQuery,
  useGetCurrentUserQuery,
} from "@/features/auth/api";
import { identifyBusiness, identifyUser, track } from "./client";
import { featureForPath } from "./paths";

/**
 * Tells PostHog who is signed in and which section they open. Rendered once,
 * in AppLayout, so only for signed-in people.
 */
export function AppAnalytics() {
  const { data: user } = useGetCurrentUserQuery();
  const { data: subscription, isLoading } = useGetCurrentSubscriptionQuery();
  const feature = featureForPath(useLocation().pathname);

  const { id, email, firstName, lastName, organization } = user ?? {};
  useEffect(() => {
    if (!id) return;
    const name = [firstName, lastName].filter(Boolean).join(" ") || undefined;
    identifyUser({ id, name, email });
  }, [id, email, firstName, lastName]);

  const orgId = organization?.id;
  const orgName = organization?.name;
  const plan = subscription?.plan?.tier;
  useEffect(() => {
    if (!orgId || !orgName || isLoading) return;
    identifyBusiness({ id: orgId, name: orgName, plan });
  }, [orgId, orgName, plan, isLoading]);

  useEffect(() => {
    track("feature_opened", { feature });
  }, [feature]);

  return null;
}
