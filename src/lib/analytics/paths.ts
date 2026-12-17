import { RouteConstants } from "@/shared/constants/routes";

const withoutTrailingSlash = (pathname: string) =>
  pathname.replace(/\/+$/, "") || "/";

export const isSignupPath = (pathname: string) =>
  withoutTrailingSlash(pathname) === RouteConstants.auth.signup.path;

/**
 * The pages inside the app a new business is recorded on: where it goes from
 * signed up to a first invoice. Adding one? Check what it shows against
 * privacy.ts, and update the privacy policy, which names them.
 */
const RECORDED_APP_PATHS: string[] = [
  "/",
  RouteConstants.customers.create.path,
  RouteConstants.invoices.create.path,
];

export const isRecordedAppPath = (pathname: string) =>
  RECORDED_APP_PATHS.includes(withoutTrailingSlash(pathname));

/**
 * The section of the app a path belongs to: "invoices", "job-cards",
 * "settings/taxes". Never a record's id.
 */
export function featureForPath(pathname: string): string {
  const [section, page] = pathname.split("/").filter(Boolean);
  if (!section) return "overview";
  return section === "settings" && page ? `settings/${page}` : section;
}
