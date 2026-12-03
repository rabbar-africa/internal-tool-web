import { Box, Stack, Text } from "@chakra-ui/react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/common/PageHeader";
import SectionLoader from "@/components/common/SectionLoader";
import { PlanFeatureGate } from "@/features/billing/components/PlanLock";
import { RouteConstants } from "@/shared/constants/routes";
import type { CreateStockPurchasePayload } from "@/shared/interface/inventory";
import {
  useCreateStockPurchaseMutation,
  useStockLedgerQuery,
  useStockPurchaseQuery,
  useUpdateStockPurchaseMutation,
} from "../api/query";
import { PurchaseForm } from "../components/PurchaseForm";

/** Stock → Record purchase. `?itemId=` starts the first line with that item. */
export function CreatePurchaseTemplate() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const itemId = params.get("itemId") ?? "";
  const { data: ledger } = useStockLedgerQuery(itemId);
  const { mutateAsync, isPending } = useCreateStockPurchaseMutation();

  const save = async (payload: CreateStockPurchasePayload) => {
    const res = await mutateAsync(payload);
    navigate(
      RouteConstants.stock.purchaseDetail.generate({ id: res.data.id }),
      {
        replace: true,
      },
    );
  };

  return (
    <PlanFeatureGate feature="inventory">
      <Stack gap="6" maxW="60rem">
        <PageHeader
          title="Record a purchase"
          subtitle="Stock bought is money out of the account you paid from. It becomes a cost only when it's used."
        />
        <PurchaseForm
          startItem={itemId ? (ledger?.data.item ?? null) : null}
          isSubmitting={isPending}
          onSubmit={save}
          onCancel={() => navigate(-1)}
        />
      </Stack>
    </PlanFeatureGate>
  );
}

export function EditPurchaseTemplate() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useStockPurchaseQuery(id);
  const { mutateAsync, isPending } = useUpdateStockPurchaseMutation();
  const purchase = data?.data;

  if (isLoading) return <SectionLoader h="60vh" />;
  if (!purchase) {
    return (
      <Text color="gray.400" py="10" textAlign="center">
        This purchase was not found.
      </Text>
    );
  }

  const save = async (payload: CreateStockPurchasePayload) => {
    await mutateAsync({ id, payload });
    navigate(RouteConstants.stock.purchaseDetail.generate({ id }), {
      replace: true,
    });
  };

  return (
    <PlanFeatureGate feature="inventory">
      <Stack gap="6" maxW="60rem">
        <PageHeader
          title={`Edit ${purchase.purchaseNumber}`}
          subtitle="Saving re-costs every part of these items used after this date."
        />
        <Box>
          <PurchaseForm
            purchase={purchase}
            isSubmitting={isPending}
            onSubmit={save}
            onCancel={() => navigate(-1)}
          />
        </Box>
      </Stack>
    </PlanFeatureGate>
  );
}
