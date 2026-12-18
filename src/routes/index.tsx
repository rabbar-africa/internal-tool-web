import { RouterProvider, createBrowserRouter } from "react-router-dom";
import { trackHistory } from "@/utils/history-trail";
import { RoutesList } from "./routeList";
import { track } from "@/lib/meta-pixel";
import { startAnalytics } from "@/lib/analytics";

const router = createBrowserRouter([...RoutesList]);
// So a page can go back past a record it just deleted.
trackHistory(router);
startAnalytics(router);
// Meta PageView on each in-app navigation. The first page's PageView comes
// from the Pixel loader itself; nothing is sent before cookies are accepted.
let lastPath = router.state.location.pathname;
router.subscribe(({ location }) => {
  if (location.pathname === lastPath) return;
  lastPath = location.pathname;
  track("PageView");
});
export default function AppRouter() {
  return (
    <RouterProvider router={router} fallbackElement={<p>Loading....</p>} />
  );
}
