import type { RouteObject } from "react-router-dom";
import { RouteConstants } from "@/shared/constants/routes";
import { lazyImport } from "@/utils/lazyImports";
import { guarded } from "@/routes/RequirePermission";

const { StockListPage } = lazyImport(
  () => import("../pages/StockListPage"),
  "StockListPage",
);
const { StockItemPage } = lazyImport(
  () => import("../pages/StockItemPage"),
  "StockItemPage",
);
const { PurchaseListPage } = lazyImport(
  () => import("../pages/PurchaseListPage"),
  "PurchaseListPage",
);
const { CreatePurchasePage } = lazyImport(
  () => import("../pages/CreatePurchasePage"),
  "CreatePurchasePage",
);
const { EditPurchasePage } = lazyImport(
  () => import("../pages/EditPurchasePage"),
  "EditPurchasePage",
);
const { PurchaseDetailPage } = lazyImport(
  () => import("../pages/PurchaseDetailPage"),
  "PurchaseDetailPage",
);
const { IssueListPage } = lazyImport(
  () => import("../pages/IssueListPage"),
  "IssueListPage",
);
const { CountListPage } = lazyImport(
  () => import("../pages/CountListPage"),
  "CountListPage",
);
const { CreateCountPage } = lazyImport(
  () => import("../pages/CreateCountPage"),
  "CreateCountPage",
);
const { CountDetailPage } = lazyImport(
  () => import("../pages/CountDetailPage"),
  "CountDetailPage",
);

const r = RouteConstants.stock;

/**
 * Stock (Premium). Reading needs `read inventory`; the forms need create or
 * update and the plan (they show the plan lock below Premium).
 */
export const StockRoutes: RouteObject[] = [
  guarded(
    "stock",
    { path: r.base.path, element: <StockListPage /> },
    { path: r.item.path, element: <StockItemPage /> },
    { path: r.purchases.path, element: <PurchaseListPage /> },
    { path: r.issues.path, element: <IssueListPage /> },
    { path: r.counts.path, element: <CountListPage /> },
  ),
  guarded(
    "stockCreate",
    { path: r.purchaseCreate.path, element: <CreatePurchasePage /> },
    { path: r.countCreate.path, element: <CreateCountPage /> },
  ),
  guarded("stockEdit", {
    path: r.purchaseEdit.path,
    element: <EditPurchasePage />,
  }),
  // Detail pages after the fixed paths, so "create" is never read as an id.
  guarded(
    "stock",
    { path: r.purchaseDetail.path, element: <PurchaseDetailPage /> },
    { path: r.countDetail.path, element: <CountDetailPage /> },
  ),
];
