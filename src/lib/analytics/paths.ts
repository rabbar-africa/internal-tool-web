import { RouteConstants } from "@/shared/constants/routes";

export const isSignupPath = (pathname: string) =>
  pathname.replace(/\/+$/, "") === RouteConstants.auth.signup.path;

/**
 * The section of the app a path belongs to: "invoices", "job-cards",
 * "settings/taxes". Never a record's id.
 */
export function featureForPath(pathname: string): string {
  const [section, page] = pathname.split("/").filter(Boolean);
  if (!section) return "overview";
  return section === "settings" && page ? `settings/${page}` : section;
}
