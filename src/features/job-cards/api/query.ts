import { useQuery, useMutation, type QueryConfigType } from "@/lib/react-query";
import { trackFirstOf } from "@/lib/meta-pixel";
import {
  assignJobCardTechnician,
  attachJobCardFile,
  createJobCard,
  deleteJobCard,
  getJobCardById,
  getJobCardDeleteImpact,
  getJobCardFinancials,
  getJobCards,
  linkJobCardInspection,
  linkJobCardInvoice,
  removeJobCardFile,
  unassignJobCardTechnician,
  unlinkJobCardInspection,
  unlinkJobCardInvoice,
  updateJobCard,
  updateJobCardStatus,
} from "./service";
import type {
  AssignTechnicianPayload,
  AttachJobCardFilePayload,
  CreateJobCardPayload,
  DeleteJobCardOptions,
  IGetJobCardFilter,
  JobCardStatus,
  UpdateJobCardPayload,
} from "@/shared/interface/job-card";
import { customQueryKey } from "@/shared/constants/query-keys";
import { invalidates } from "@/shared/constants/query-invalidations";

export const useGetJobCardsQuery = (
  filter?: IGetJobCardFilter,
  config?: QueryConfigType<typeof getJobCards>,
) =>
  useQuery({
    queryKey: [customQueryKey.jobCards.getAll, filter],
    queryFn: () => getJobCards(filter),
    ...config,
  });

export const useGetJobCardByIdQuery = (id: string) =>
  useQuery({
    queryKey: [customQueryKey.jobCards.getById, id],
    queryFn: () => getJobCardById(id),
    enabled: Boolean(id),
  });

export const useGetJobCardFinancialsQuery = (id: string) =>
  useQuery({
    queryKey: [customQueryKey.jobCards.financials, id],
    queryFn: () => getJobCardFinancials(id),
    enabled: Boolean(id),
  });

export const useCreateJobCardMutation = () =>
  useMutation({
    mutationFn: (payload: CreateJobCardPayload) => createJobCard(payload),
    onSuccess: () =>
      trackFirstOf("jobcard", async () => {
        const res = await getJobCards({ page: 1, limit: 1 });
        return res.meta?.total;
      }),
    meta: {
      event: "job_card_created",
      successMessage: "Job card created successfully",
      invalidatesQueryKeys: invalidates.jobCardCreated,
    },
  });

export const useUpdateJobCardMutation = () =>
  useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateJobCardPayload;
    }) => updateJobCard(id, payload),
    meta: {
      successMessage: "Job card updated successfully",
      invalidatesQueryKeys: invalidates.jobCard,
    },
  });

export const useUpdateJobCardStatusMutation = () =>
  useMutation({
    mutationFn: ({
      id,
      status,
      closedAt,
    }: {
      id: string;
      status: JobCardStatus;
      closedAt?: string;
    }) => updateJobCardStatus(id, status, closedAt),
    meta: {
      successMessage: "Job card status updated",
      invalidatesQueryKeys: invalidates.jobCard,
    },
  });

export const useGetJobCardDeleteImpactQuery = (id: string) =>
  useQuery({
    queryKey: [customQueryKey.jobCards.deleteImpact, id],
    queryFn: () => getJobCardDeleteImpact(id),
    enabled: Boolean(id),
    // Money may have been added since this was last opened: always ask afresh.
    staleTime: 0,
    gcTime: 0,
  });

export const useDeleteJobCardMutation = () =>
  useMutation({
    mutationFn: ({
      id,
      options,
    }: {
      id: string;
      options?: DeleteJobCardOptions;
    }) => deleteJobCard(id, options),
    meta: {
      deletes: ({ id }: { id: string }) => id,
      successMessage: "Job card deleted",
      invalidatesQueryKeys: invalidates.jobCardDeleted,
    },
  });

// ── Technician assignment ────────────────────────────────────────────────────

export const useAssignJobCardTechnicianMutation = () =>
  useMutation({
    mutationFn: ({
      jobCardId,
      ...payload
    }: { jobCardId: string } & AssignTechnicianPayload) =>
      assignJobCardTechnician(jobCardId, payload),
    meta: {
      successMessage: "Technician assigned",
      invalidatesQueryKeys: invalidates.technician,
    },
  });

export const useUnassignJobCardTechnicianMutation = () =>
  useMutation({
    mutationFn: ({
      jobCardId,
      technicianId,
    }: {
      jobCardId: string;
      technicianId: string;
    }) => unassignJobCardTechnician(jobCardId, technicianId),
    meta: {
      successMessage: "Technician unassigned",
      invalidatesQueryKeys: invalidates.technician,
    },
  });

// ── Files ────────────────────────────────────────────────────────────────────

export const useAttachJobCardFileMutation = () =>
  useMutation({
    mutationFn: ({
      jobCardId,
      ...payload
    }: { jobCardId: string } & AttachJobCardFilePayload) =>
      attachJobCardFile(jobCardId, payload),
    meta: {
      successMessage: "File attached",
      invalidatesQueryKeys: invalidates.jobCardDetail,
    },
  });

export const useRemoveJobCardFileMutation = () =>
  useMutation({
    mutationFn: ({
      jobCardId,
      fileId,
    }: {
      jobCardId: string;
      fileId: string;
    }) => removeJobCardFile(jobCardId, fileId),
    meta: {
      successMessage: "File removed",
      invalidatesQueryKeys: invalidates.jobCardDetail,
    },
  });

// ── Linking invoices / inspections ──────────────────────────────────────────

export const useLinkJobCardInvoiceMutation = () =>
  useMutation({
    mutationFn: ({
      jobCardId,
      invoiceId,
    }: {
      jobCardId: string;
      invoiceId: string;
    }) => linkJobCardInvoice(jobCardId, invoiceId),
    meta: {
      successMessage: "Invoice linked to job card",
      invalidatesQueryKeys: invalidates.jobCard,
    },
  });

export const useUnlinkJobCardInvoiceMutation = () =>
  useMutation({
    mutationFn: ({
      jobCardId,
      invoiceId,
    }: {
      jobCardId: string;
      invoiceId: string;
    }) => unlinkJobCardInvoice(jobCardId, invoiceId),
    meta: {
      successMessage: "Invoice unlinked",
      invalidatesQueryKeys: invalidates.jobCard,
    },
  });

export const useLinkJobCardInspectionMutation = () =>
  useMutation({
    mutationFn: ({
      jobCardId,
      inspectionId,
    }: {
      jobCardId: string;
      inspectionId: string;
    }) => linkJobCardInspection(jobCardId, inspectionId),
    meta: {
      successMessage: "Inspection linked to job card",
      invalidatesQueryKeys: invalidates.jobCardInspection,
    },
  });

export const useUnlinkJobCardInspectionMutation = () =>
  useMutation({
    mutationFn: ({
      jobCardId,
      inspectionId,
    }: {
      jobCardId: string;
      inspectionId: string;
    }) => unlinkJobCardInspection(jobCardId, inspectionId),
    meta: {
      successMessage: "Inspection unlinked",
      invalidatesQueryKeys: invalidates.jobCardInspection,
    },
  });
