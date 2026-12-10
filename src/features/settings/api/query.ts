import { useMutation, useQuery } from "@tanstack/react-query";
import { invalidates } from "@/shared/constants/query-invalidations";
import {
  getBanks,
  resolveBankAccount,
  createOrganizationAddress,
  createOrganizationBankAccount,
  createOrganizationCurrency,
  createInvoiceTemplate,
  createOrganizationTax,
  deleteOrganizationAddress,
  deleteOrganizationBankAccount,
  deleteOrganizationCurrency,
  deleteOrganizationTax,
  deleteOrganizationTemplate,
  getOrganizationAddresses,
  getOrganizationBankAccounts,
  getOrganizationCurrencies,
  getOrganizationDetails,
  getOrganizationTaxes,
  getOrganizationTemplates,
  getOrganizationTransactionSeries,
  setDefaultOrganizationCurrency,
  setPrimaryOrganizationAddress,
  setPrimaryOrganizationBankAccount,
  updateOrganizationAddress,
  updateOrganizationBankAccount,
  updateOrganizationCurrency,
  updateOrganizationConfig,
  updateOrganizationDetails,
  updateOrganizationTax,
  updateOrganizationTemplate,
  updateOrganizationTransactionSeries,
  uploadOrganizationLogo,
  cancelBusinessDeletion,
  getBusinessDeletionStatus,
  requestBusinessDeletionCode,
  scheduleBusinessDeletion,
} from "./service";
import { customQueryKey } from "@/shared/constants/query-keys";
import { BILLING_OVERVIEW_KEY } from "@/features/billing/api/query";
import type { QueryConfigType } from "@/lib/react-query";
import type {
  CreateOrgAddressPayload,
  CreateOrgBankAccountPayload,
  CreateOrgCurrencyPayload,
  CreateOrgTaxPayload,
  OrgTemplatePayload,
  TxnSeriesModule,
  UpdateOrgConfigPayload,
  UpsertOrgTransactionSeriesPayload,
  ScheduleBusinessDeletionPayload,
} from "@/shared/interface/settings";

const orgKeys = customQueryKey.organizations;

// ─── Organization details ────────────────────────────────────────────────────

export const useGetOrganizationDetails = (
  config?: QueryConfigType<typeof getOrganizationDetails>,
) => {
  return useQuery({
    queryKey: [orgKeys.details],
    queryFn: getOrganizationDetails,
    ...config,
  });
};

export const useUpdateOrganizationDetails = () => {
  return useMutation({
    mutationKey: [orgKeys.details],
    mutationFn: updateOrganizationDetails,
    meta: {
      successMessage: "Organization details updated successfully",
      invalidatesQueryKeys: [[orgKeys.details]],
    },
  });
};

export const useUploadOrganizationLogo = () => {
  return useMutation({
    mutationFn: uploadOrganizationLogo,
    meta: {
      successMessage: "Logo updated successfully",
      // The signed-in user carries the logo too: invoice PDFs and the
      // dashboard's "Get started" card read it from there.
      invalidatesQueryKeys: [[orgKeys.details], [customQueryKey.user.getMe]],
    },
  });
};

// ─── General configuration ─────────────────────────────────────────────────

export const useUpdateOrganizationConfig = () => {
  return useMutation({
    mutationFn: (payload: Partial<UpdateOrgConfigPayload>) =>
      updateOrganizationConfig(payload),
    meta: {
      successMessage: "Configuration updated successfully",
      invalidatesQueryKeys: [[orgKeys.details]],
    },
  });
};

/**
 * Settings → Taxes: VAT registration (config) and the business's TIN (its
 * details), saved together under one message.
 */
export const useSaveVatSettingsMutation = () =>
  useMutation({
    mutationFn: async ({
      config,
      taxId,
    }: {
      config?: Pick<
        UpdateOrgConfigPayload,
        "vatRegistered" | "vatRegisteredFrom"
      >;
      /** Only when it changed; "" clears it. */
      taxId?: string;
    }) => {
      if (config) await updateOrganizationConfig(config);
      if (taxId !== undefined) await updateOrganizationDetails({ taxId });
    },
    meta: {
      successMessage: "VAT settings saved",
      invalidatesQueryKeys: [[orgKeys.details]],
    },
  });

// ─── Addresses ───────────────────────────────────────────────────────────────

export const useGetOrganizationAddresses = (
  config?: QueryConfigType<typeof getOrganizationAddresses>,
) => {
  return useQuery({
    queryKey: [orgKeys.addresses],
    queryFn: getOrganizationAddresses,
    ...config,
  });
};

export const useCreateOrganizationAddress = () => {
  return useMutation({
    mutationFn: (payload: CreateOrgAddressPayload) =>
      createOrganizationAddress(payload),
    meta: {
      successMessage: "Address added successfully",
      invalidatesQueryKeys: [[orgKeys.addresses]],
    },
  });
};

export const useUpdateOrganizationAddress = () => {
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<CreateOrgAddressPayload & { isActive: boolean }>;
    }) => updateOrganizationAddress(id, payload),
    meta: {
      successMessage: "Address updated successfully",
      invalidatesQueryKeys: [[orgKeys.addresses]],
    },
  });
};

export const useDeleteOrganizationAddress = () => {
  return useMutation({
    mutationFn: (id: string) => deleteOrganizationAddress(id),
    meta: {
      successMessage: "Address removed",
      invalidatesQueryKeys: [[orgKeys.addresses]],
    },
  });
};

export const useSetPrimaryOrganizationAddress = () => {
  return useMutation({
    mutationFn: (id: string) => setPrimaryOrganizationAddress(id),
    meta: {
      successMessage: "Primary address updated",
      invalidatesQueryKeys: [[orgKeys.addresses]],
    },
  });
};

// ─── Bank accounts ───────────────────────────────────────────────────────────

export const useGetOrganizationBankAccounts = (
  params: { includeCash?: boolean } = {},
  config?: QueryConfigType<typeof getOrganizationBankAccounts>,
) => {
  const includeCash = Boolean(params.includeCash);
  return useQuery({
    // Mutations invalidate the bare key, which prefix-matches both lists.
    queryKey: [orgKeys.bankAccounts, { includeCash }],
    queryFn: () => getOrganizationBankAccounts({ includeCash }),
    ...config,
  });
};

export const useCreateOrganizationBankAccount = () => {
  return useMutation({
    mutationFn: (payload: CreateOrgBankAccountPayload) =>
      createOrganizationBankAccount(payload),
    meta: {
      successMessage: "Bank account added successfully",
      invalidatesQueryKeys: [[orgKeys.bankAccounts]],
    },
  });
};

export const useUpdateOrganizationBankAccount = () => {
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<CreateOrgBankAccountPayload>;
    }) => updateOrganizationBankAccount(id, payload),
    meta: {
      successMessage: "Bank account updated successfully",
      invalidatesQueryKeys: invalidates.bankAccount,
    },
  });
};

export const useDeleteOrganizationBankAccount = () => {
  return useMutation({
    mutationFn: (id: string) => deleteOrganizationBankAccount(id),
    meta: {
      successMessage: "Bank account removed",
      invalidatesQueryKeys: invalidates.bankAccount,
    },
  });
};

export const useSetPrimaryOrganizationBankAccount = () => {
  return useMutation({
    mutationFn: (id: string) => setPrimaryOrganizationBankAccount(id),
    meta: {
      successMessage: "Primary bank account updated",
      invalidatesQueryKeys: [[orgKeys.bankAccounts]],
    },
  });
};

// ─── Currencies ──────────────────────────────────────────────────────────────

export const useGetOrganizationCurrencies = (
  config?: QueryConfigType<typeof getOrganizationCurrencies>,
) => {
  return useQuery({
    queryKey: [orgKeys.currencies],
    queryFn: getOrganizationCurrencies,
    ...config,
  });
};

export const useCreateOrganizationCurrency = () => {
  return useMutation({
    mutationFn: (payload: CreateOrgCurrencyPayload) =>
      createOrganizationCurrency(payload),
    meta: {
      successMessage: "Currency added successfully",
      invalidatesQueryKeys: [[orgKeys.currencies]],
    },
  });
};

export const useUpdateOrganizationCurrency = () => {
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<
        Omit<CreateOrgCurrencyPayload, "code"> & { isActive: boolean }
      >;
    }) => updateOrganizationCurrency(id, payload),
    meta: {
      successMessage: "Currency updated successfully",
      invalidatesQueryKeys: [[orgKeys.currencies]],
    },
  });
};

export const useDeleteOrganizationCurrency = () => {
  return useMutation({
    mutationFn: (id: string) => deleteOrganizationCurrency(id),
    meta: {
      successMessage: "Currency removed",
      invalidatesQueryKeys: [[orgKeys.currencies]],
    },
  });
};

export const useSetDefaultOrganizationCurrency = () => {
  return useMutation({
    mutationFn: (id: string) => setDefaultOrganizationCurrency(id),
    meta: {
      successMessage: "Default currency updated",
      invalidatesQueryKeys: [[orgKeys.currencies], [orgKeys.details]],
    },
  });
};

// ─── Templates ───────────────────────────────────────────────────────────────

export const useGetOrganizationTemplates = (
  config?: QueryConfigType<typeof getOrganizationTemplates>,
) => {
  return useQuery({
    queryKey: [orgKeys.templates],
    queryFn: getOrganizationTemplates,
    ...config,
  });
};

// Saving changes how invoices look, so anything showing one has to refetch.
const TEMPLATE_INVALIDATIONS = [
  [orgKeys.templates],
  [customQueryKey.invoices.getById],
  BILLING_OVERVIEW_KEY,
];

export const useCreateInvoiceTemplate = () => {
  return useMutation({
    mutationFn: (payload: OrgTemplatePayload) => createInvoiceTemplate(payload),
    meta: {
      successMessage: "Template created",
      invalidatesQueryKeys: TEMPLATE_INVALIDATIONS,
    },
  });
};

export const useUpdateOrganizationTemplate = () => {
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: OrgTemplatePayload;
    }) => updateOrganizationTemplate(id, payload),
    meta: {
      successMessage: "Template saved",
      invalidatesQueryKeys: TEMPLATE_INVALIDATIONS,
    },
  });
};

export const useDeleteOrganizationTemplate = () => {
  return useMutation({
    mutationFn: (id: string) => deleteOrganizationTemplate(id),
    meta: {
      successMessage: "Template deleted",
      invalidatesQueryKeys: TEMPLATE_INVALIDATIONS,
    },
  });
};

// ─── Taxes ───────────────────────────────────────────────────────────────────

export const useGetOrganizationTaxes = (
  config?: QueryConfigType<typeof getOrganizationTaxes>,
) => {
  return useQuery({
    queryKey: [orgKeys.taxes],
    queryFn: getOrganizationTaxes,
    ...config,
  });
};

export const useCreateOrganizationTax = () => {
  return useMutation({
    mutationFn: (payload: CreateOrgTaxPayload) =>
      createOrganizationTax(payload),
    meta: {
      successMessage: "Tax added successfully",
      invalidatesQueryKeys: [[orgKeys.taxes]],
    },
  });
};

export const useUpdateOrganizationTax = () => {
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<CreateOrgTaxPayload & { isActive: boolean }>;
    }) => updateOrganizationTax(id, payload),
    meta: {
      successMessage: "Tax updated successfully",
      invalidatesQueryKeys: [[orgKeys.taxes]],
    },
  });
};

export const useDeleteOrganizationTax = () => {
  return useMutation({
    mutationFn: (id: string) => deleteOrganizationTax(id),
    meta: {
      successMessage: "Tax removed",
      invalidatesQueryKeys: [[orgKeys.taxes]],
    },
  });
};

// ─── Transaction series ──────────────────────────────────────────────────────

export const useGetOrganizationTransactionSeries = (
  config?: QueryConfigType<typeof getOrganizationTransactionSeries>,
) => {
  return useQuery({
    queryKey: [orgKeys.transactionSeries],
    queryFn: getOrganizationTransactionSeries,
    ...config,
  });
};

export const useUpdateOrganizationTransactionSeries = () => {
  return useMutation({
    mutationFn: ({
      module,
      payload,
    }: {
      module: TxnSeriesModule;
      payload: UpsertOrgTransactionSeriesPayload;
    }) => updateOrganizationTransactionSeries(module, payload),
    meta: {
      successMessage: "Transaction series saved",
      invalidatesQueryKeys: [[orgKeys.transactionSeries]],
    },
  });
};

// ─── Bank lookup ─────────────────────────────────────────────────────────────

/** Paystack's bank list — static enough to cache for the session. */
export const useBanksQuery = () =>
  useQuery({
    queryKey: [customQueryKey.banks.list],
    queryFn: getBanks,
    staleTime: 24 * 60 * 60 * 1000,
  });

/**
 * Looks up the name on an account. Only runs once the bank is chosen and the
 * number is a full 10-digit NUBAN, so a half-typed number never hits the API.
 */
export const useResolveBankAccountQuery = (
  accountNumber: string,
  bankCode?: string,
) =>
  useQuery({
    queryKey: [customQueryKey.banks.resolve, bankCode, accountNumber],
    queryFn: () => resolveBankAccount(accountNumber, bankCode as string),
    enabled: Boolean(bankCode) && /^\d{10}$/.test(accountNumber),
    staleTime: Infinity,
  });

// ─── Deleting the business ──────────────────────────────────────────────────

const DELETION_KEY = [customQueryKey.organizations.deletion] as const;

/**
 * Whether a deletion is scheduled, for the banner every page shows, and
 * whether this user is the owner, who alone may request or cancel one.
 */
export const useBusinessDeletionStatusQuery = (enabled = true) =>
  useQuery({
    queryKey: DELETION_KEY,
    queryFn: getBusinessDeletionStatus,
    enabled,
  });

export const useRequestBusinessDeletionCodeMutation = () =>
  useMutation({
    mutationFn: requestBusinessDeletionCode,
    // A 409 means one was scheduled meanwhile: show it.
    meta: { invalidatesQueryKeys: [DELETION_KEY] },
  });

// Scheduling pauses automatic renewal, and cancelling restores it.
const DELETION_INVALIDATIONS = [DELETION_KEY, BILLING_OVERVIEW_KEY];

export const useScheduleBusinessDeletionMutation = () =>
  useMutation({
    mutationFn: (payload: ScheduleBusinessDeletionPayload) =>
      scheduleBusinessDeletion(payload),
    meta: { invalidatesQueryKeys: DELETION_INVALIDATIONS },
  });

export const useCancelBusinessDeletionMutation = () =>
  useMutation({
    mutationFn: cancelBusinessDeletion,
    meta: {
      successMessage: "Deletion cancelled. Your business stays.",
      invalidatesQueryKeys: DELETION_INVALIDATIONS,
    },
  });
