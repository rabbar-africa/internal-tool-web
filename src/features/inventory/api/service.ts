import { axios } from "@/lib/axios";
import { buildUrlWithQueryParams } from "@/utils/build-url-query";
import type { ApiResponse } from "@/shared/interface/api";
import type {
  CreateStockAdjustmentPayload,
  CreateStockIssuePayload,
  CreateStockPurchasePayload,
  CreateStockReturnPayload,
  SetOpeningStockPayload,
  SetTrackingPayload,
  SetTrackingResponse,
  StockAdjustment,
  StockAdjustmentsFilter,
  StockIssue,
  StockIssuesFilter,
  StockIssuesMeta,
  StockItem,
  StockItemsFilter,
  StockItemsMeta,
  StockLedger,
  StockPurchase,
  StockPurchasesFilter,
  StockPurchasesMeta,
  UpdateStockIssuePayload,
  UpdateStockPurchasePayload,
} from "@/shared/interface/inventory";

/** A list whose `meta` carries more than the usual paging. */
type ListResponse<T, M> = Omit<ApiResponse<T[]>, "meta"> & { meta: M };

const BASE = "/stock";

// ─── Items ────────────────────────────────────────────────────────────────

export const getStockItems = async (filter?: StockItemsFilter) => {
  const { data } = await axios.get<ListResponse<StockItem, StockItemsMeta>>(
    buildUrlWithQueryParams(`${BASE}/items`, filter),
  );
  return data;
};

export const getStockLedger = async (
  itemId: string,
  range?: { from?: string; to?: string },
) => {
  const { data } = await axios.get<ApiResponse<StockLedger>>(
    buildUrlWithQueryParams(`${BASE}/items/${itemId}/movements`, range),
  );
  return data;
};

/** On a catalog item, the response is the business's own copy. */
export const setItemTracking = async (
  itemId: string,
  payload: SetTrackingPayload,
) => {
  const { data } = await axios.patch<ApiResponse<SetTrackingResponse>>(
    `/items/${itemId}/tracking`,
    payload,
  );
  return data;
};

export const setOpeningStock = async (payload: SetOpeningStockPayload) => {
  const { data } = await axios.post<ApiResponse<StockItem[]>>(
    `${BASE}/opening`,
    payload,
  );
  return data;
};

// ─── Purchases ────────────────────────────────────────────────────────────

export const getStockPurchases = async (filter?: StockPurchasesFilter) => {
  const { data } = await axios.get<
    ListResponse<StockPurchase, StockPurchasesMeta>
  >(buildUrlWithQueryParams(`${BASE}/purchases`, filter));
  return data;
};

export const getStockPurchase = async (id: string) => {
  const { data } = await axios.get<ApiResponse<StockPurchase>>(
    `${BASE}/purchases/${id}`,
  );
  return data;
};

export const createStockPurchase = async (
  payload: CreateStockPurchasePayload,
) => {
  const { data } = await axios.post<ApiResponse<StockPurchase>>(
    `${BASE}/purchases`,
    payload,
  );
  return data;
};

export const updateStockPurchase = async (
  id: string,
  payload: UpdateStockPurchasePayload,
) => {
  const { data } = await axios.patch<ApiResponse<StockPurchase>>(
    `${BASE}/purchases/${id}`,
    payload,
  );
  return data;
};

export const deleteStockPurchase = async (id: string) => {
  await axios.delete(`${BASE}/purchases/${id}`);
};

// ─── Issues and returns ───────────────────────────────────────────────────

export const getStockIssues = async (filter?: StockIssuesFilter) => {
  const { data } = await axios.get<ListResponse<StockIssue, StockIssuesMeta>>(
    buildUrlWithQueryParams(`${BASE}/issues`, filter),
  );
  return data;
};

export const createStockIssue = async (payload: CreateStockIssuePayload) => {
  const { data } = await axios.post<ApiResponse<StockIssue>>(
    `${BASE}/issues`,
    payload,
  );
  return data;
};

export const updateStockIssue = async (
  id: string,
  payload: UpdateStockIssuePayload,
) => {
  const { data } = await axios.patch<ApiResponse<StockIssue>>(
    `${BASE}/issues/${id}`,
    payload,
  );
  return data;
};

export const createStockReturn = async (
  issueId: string,
  payload: CreateStockReturnPayload,
) => {
  const { data } = await axios.post<ApiResponse<StockIssue>>(
    `${BASE}/issues/${issueId}/returns`,
    payload,
  );
  return data;
};

// ─── Stock counts ─────────────────────────────────────────────────────────

export const getStockAdjustments = async (filter?: StockAdjustmentsFilter) => {
  const { data } = await axios.get<ApiResponse<StockAdjustment[]>>(
    buildUrlWithQueryParams(`${BASE}/adjustments`, filter),
  );
  return data;
};

export const getStockAdjustment = async (id: string) => {
  const { data } = await axios.get<ApiResponse<StockAdjustment>>(
    `${BASE}/adjustments/${id}`,
  );
  return data;
};

export const createStockAdjustment = async (
  payload: CreateStockAdjustmentPayload,
) => {
  const { data } = await axios.post<ApiResponse<StockAdjustment>>(
    `${BASE}/adjustments`,
    payload,
  );
  return data;
};
