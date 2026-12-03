import { keepPreviousData } from "@tanstack/react-query";
import { useMutation, useQuery } from "@/lib/react-query";
import { customQueryKey } from "@/shared/constants/query-keys";
import { invalidates } from "@/shared/constants/query-invalidations";
import type {
  CreateStockAdjustmentPayload,
  CreateStockIssuePayload,
  CreateStockPurchasePayload,
  CreateStockReturnPayload,
  SetOpeningStockPayload,
  SetTrackingPayload,
  StockAdjustmentsFilter,
  StockIssuesFilter,
  StockItemsFilter,
  StockPurchasesFilter,
  UpdateStockIssuePayload,
  UpdateStockPurchasePayload,
} from "@/shared/interface/inventory";
import {
  createStockAdjustment,
  createStockIssue,
  createStockPurchase,
  createStockReturn,
  deleteStockPurchase,
  getStockAdjustment,
  getStockAdjustments,
  getStockIssues,
  getStockItems,
  getStockLedger,
  getStockPurchase,
  getStockPurchases,
  setItemTracking,
  setOpeningStock,
  updateStockIssue,
  updateStockPurchase,
} from "./service";

const keys = customQueryKey.stock;

// ─── Reads ────────────────────────────────────────────────────────────────

export const useStockItemsQuery = (
  filter?: StockItemsFilter,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: [keys.items, filter],
    queryFn: () => getStockItems(filter),
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
  });

export const useStockLedgerQuery = (
  itemId: string,
  range?: { from?: string; to?: string },
) =>
  useQuery({
    queryKey: [keys.ledger, itemId, range],
    queryFn: () => getStockLedger(itemId, range),
    enabled: Boolean(itemId),
    placeholderData: keepPreviousData,
  });

export const useStockPurchasesQuery = (filter?: StockPurchasesFilter) =>
  useQuery({
    queryKey: [keys.purchases, filter],
    queryFn: () => getStockPurchases(filter),
    placeholderData: keepPreviousData,
  });

export const useStockPurchaseQuery = (id: string) =>
  useQuery({
    queryKey: [keys.purchase, id],
    queryFn: () => getStockPurchase(id),
    enabled: Boolean(id),
  });

export const useStockIssuesQuery = (
  filter?: StockIssuesFilter,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: [keys.issues, filter],
    queryFn: () => getStockIssues(filter),
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
  });

export const useStockAdjustmentsQuery = (filter?: StockAdjustmentsFilter) =>
  useQuery({
    queryKey: [keys.adjustments, filter],
    queryFn: () => getStockAdjustments(filter),
    placeholderData: keepPreviousData,
  });

export const useStockAdjustmentQuery = (id: string) =>
  useQuery({
    queryKey: [keys.adjustment, id],
    queryFn: () => getStockAdjustment(id),
    enabled: Boolean(id),
  });

// ─── Writes ───────────────────────────────────────────────────────────────

export const useSetItemTrackingMutation = () =>
  useMutation({
    mutationFn: ({
      itemId,
      payload,
    }: {
      itemId: string;
      payload: SetTrackingPayload;
    }) => setItemTracking(itemId, payload),
    meta: { invalidatesQueryKeys: invalidates.stockItem },
  });

export const useSetOpeningStockMutation = () =>
  useMutation({
    mutationFn: (payload: SetOpeningStockPayload) => setOpeningStock(payload),
    meta: {
      successMessage: "Opening stock saved",
      // Opening stock can re-cost what was issued after it.
      invalidatesQueryKeys: invalidates.stockMovement,
    },
  });

export const useCreateStockPurchaseMutation = () =>
  useMutation({
    mutationFn: (payload: CreateStockPurchasePayload) =>
      createStockPurchase(payload),
    meta: {
      successMessage: "Purchase recorded",
      invalidatesQueryKeys: invalidates.stockPurchaseCreated,
    },
  });

export const useUpdateStockPurchaseMutation = () =>
  useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateStockPurchasePayload;
    }) => updateStockPurchase(id, payload),
    meta: {
      successMessage: "Purchase updated",
      invalidatesQueryKeys: invalidates.stockPurchase,
    },
  });

export const useDeleteStockPurchaseMutation = () =>
  useMutation({
    mutationFn: (id: string) => deleteStockPurchase(id),
    meta: {
      deletes: (id: string) => id,
      successMessage: "Purchase deleted",
      invalidatesQueryKeys: invalidates.stockPurchase,
    },
  });

export const useCreateStockIssueMutation = () =>
  useMutation({
    mutationFn: (payload: CreateStockIssuePayload) => createStockIssue(payload),
    meta: {
      successMessage: "Parts taken off the shelf",
      invalidatesQueryKeys: invalidates.stockMovement,
    },
  });

export const useUpdateStockIssueMutation = () =>
  useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateStockIssuePayload;
    }) => updateStockIssue(id, payload),
    meta: {
      successMessage: "Parts used updated",
      invalidatesQueryKeys: invalidates.stockMovement,
    },
  });

export const useCreateStockReturnMutation = () =>
  useMutation({
    mutationFn: ({
      issueId,
      payload,
    }: {
      issueId: string;
      payload: CreateStockReturnPayload;
    }) => createStockReturn(issueId, payload),
    meta: {
      successMessage: "Parts returned to the shelf",
      invalidatesQueryKeys: invalidates.stockMovement,
    },
  });

export const useCreateStockAdjustmentMutation = () =>
  useMutation({
    mutationFn: (payload: CreateStockAdjustmentPayload) =>
      createStockAdjustment(payload),
    meta: {
      successMessage: "Stock count saved",
      invalidatesQueryKeys: invalidates.stockCountCreated,
    },
  });
