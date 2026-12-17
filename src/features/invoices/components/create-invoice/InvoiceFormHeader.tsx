import { REPLAY_SAFE } from "@/lib/analytics";
import { useMemo, useState } from "react";
import { Box, Flex, Grid, IconButton, Stack, Text } from "@chakra-ui/react";
import type { FormikProps } from "formik";
import { CustomSelect } from "@/components/input/CustomSelect";
import { CustomInput } from "@/components/input/CustomInput";
import { MAX_LENGTH } from "@/shared/constants/input-limits";
import type { CreateInvoiceFormValues } from "@/shared/interface/invoice";
import {
  CUSTOM_TERMS,
  PAYMENT_TERMS_OPTIONS,
  addDays,
  dueDateAfterDateChange,
  termsFromDates,
} from "@/features/invoices/utils/payment-terms";
import type { ICustomer } from "@/shared/interface/customer";
import type { Vehicle } from "@/features/customers/api/service";
import { InvoiceNumberConfigModal } from "./InvoiceNumberConfigModal";
import { CustomerVehicleSection } from "./CustomerVehicleSection";
import {
  useGetOrganizationTemplates,
  useGetOrganizationTransactionSeries,
} from "@/features/settings/api";
import { AccountSelect } from "@/features/settings/components/account-details/AccountSelect";

/** A select can't hold an empty value, so "use the default" needs a name. */
const ORG_DEFAULT_TEMPLATE = "organization-default";

interface InvoiceFormHeaderProps {
  formik: FormikProps<CreateInvoiceFormValues>;
  customerOptions: { label: string; value: string; subLabel?: string }[];
  selectedCustomer: ICustomer | null;
  onAddNewCustomer: (customer: ICustomer) => void;
  onCustomerSearch: (query: string) => void;
  isSearchingCustomers: boolean;
  vehicleOptions?: { label: string; value: string; subLabel?: string }[];
  vehiclesLoading?: boolean;
  addVehicleOpen?: boolean;
  onOpenAddVehicle?: () => void;
  onCloseAddVehicle?: () => void;
  onVehicleSaved?: (vehicle: Vehicle) => void;
}

export function InvoiceFormHeader({
  formik,
  customerOptions,
  selectedCustomer,
  onAddNewCustomer,
  onCustomerSearch,
  isSearchingCustomers,
  vehicleOptions = [],
  vehiclesLoading = false,
  addVehicleOpen = false,
  onOpenAddVehicle,
  onCloseAddVehicle,
  onVehicleSaved,
}: InvoiceFormHeaderProps) {
  const { data: templatesData } = useGetOrganizationTemplates();
  const terms = termsFromDates(formik.values.date, formik.values.dueDate);

  const templateOptions = useMemo(() => {
    const templates = (templatesData?.data ?? []).filter(
      (template) => template.module === "INVOICE",
    );
    return templates.length === 0
      ? []
      : [
          { label: "Organization default", value: ORG_DEFAULT_TEMPLATE },
          ...templates.map((template) => ({
            label: template.name,
            value: template.id,
          })),
        ];
  }, [templatesData]);
  const [showConfig, setShowConfig] = useState(false);

  const { data: txnSeriesData } = useGetOrganizationTransactionSeries();
  const isAutoInvoiceNumber = useMemo(
    () =>
      (txnSeriesData?.data ?? []).find((s) => s.module === "INVOICE")
        ?.autoGenerate ?? true,
    [txnSeriesData?.data],
  );

  return (
    <>
      <Grid
        templateColumns={{ base: "1fr", md: "1fr 1fr" }}
        gap={{ base: "6", md: "10" }}
        p={{ base: "4", md: "6" }}
      >
        <CustomerVehicleSection
          formik={formik}
          customerOptions={customerOptions}
          selectedCustomer={selectedCustomer}
          onAddNewCustomer={onAddNewCustomer}
          onCustomerSearch={onCustomerSearch}
          isSearchingCustomers={isSearchingCustomers}
          vehicleOptions={vehicleOptions}
          vehiclesLoading={vehiclesLoading}
          addVehicleOpen={addVehicleOpen}
          onOpenAddVehicle={onOpenAddVehicle}
          onCloseAddVehicle={onCloseAddVehicle}
          onVehicleSaved={onVehicleSaved}
        />

        {/* Right: Invoice metadata */}
        <Stack gap="4">
          {/* Invoice # + Order Number */}
          <Grid templateColumns="1fr" gap="4">
            <Box>
              <Text
                className={REPLAY_SAFE}
                fontSize=".625rem"
                fontWeight="600"
                color="gray.300"
                textTransform="uppercase"
                letterSpacing="0.05em"
                mb=".625rem"
              >
                Invoice #
                <Text as="span" color="error.300" ml="0.5">
                  *
                </Text>
              </Text>
              <Flex align="center" gap="2">
                <Box flex={1}>
                  <CustomInput
                    placeholder="e.g. RINV-123456"
                    name="invoiceNumber"
                    value={formik.values.invoiceNumber}
                    maxLength={MAX_LENGTH.documentNumber}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    disabled={isAutoInvoiceNumber}
                    error={
                      (formik.touched.invoiceNumber ||
                        formik.submitCount > 0) &&
                      formik.errors.invoiceNumber
                        ? String(formik.errors.invoiceNumber)
                        : undefined
                    }
                  />
                </Box>
                <IconButton
                  className={REPLAY_SAFE}
                  aria-label="Configure invoice number"
                  variant="ghost"
                  size="sm"
                  color="gray.300"
                  _hover={{ color: "primary.400", bg: "primary.50" }}
                  onClick={() => setShowConfig(true)}
                  mt={formik.errors.invoiceNumber ? "-4" : "0"}
                >
                  ⚙
                </IconButton>
              </Flex>
            </Box>
            {/* 
            <CustomInput
              label="Order Number"
              placeholder="e.g. PO-12345"
              name="referenceNumber"
              value={formik.values.referenceNumber}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
            /> */}
          </Grid>

          {/* Invoice Date + Terms + Due Date */}
          <Grid templateColumns={{ base: "1fr", lg: "1fr 1fr" }} gap="4">
            <CustomInput
              label="Invoice Date"
              type="date"
              required
              name="date"
              value={formik.values.date}
              onChange={(e) => {
                formik.setFieldValue(
                  "dueDate",
                  dueDateAfterDateChange(
                    formik.values.date,
                    e.target.value,
                    formik.values.dueDate,
                  ),
                );
                formik.handleChange(e);
              }}
              onBlur={formik.handleBlur}
              error={
                formik.touched.date && formik.errors.date
                  ? String(formik.errors.date)
                  : undefined
              }
            />
            <CustomInput
              label="Due Date"
              type="date"
              required
              name="dueDate"
              value={formik.values.dueDate}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={
                formik.touched.dueDate && formik.errors.dueDate
                  ? String(formik.errors.dueDate)
                  : undefined
              }
            />
          </Grid>

          <CustomSelect
            label="Payment Terms"
            options={
              terms.value === CUSTOM_TERMS
                ? [...PAYMENT_TERMS_OPTIONS, terms]
                : PAYMENT_TERMS_OPTIONS
            }
            value={[terms.value]}
            onChange={(opt: { value: string[] }) => {
              const val = Array.isArray(opt?.value)
                ? opt.value[0]
                : (opt?.value ?? "0");
              // Re-picking the custom row asks for nothing new.
              if (val === CUSTOM_TERMS) return;
              const dueDate = addDays(formik.values.date, Number(val));
              if (dueDate) formik.setFieldValue("dueDate", dueDate);
            }}
          />

          <AccountSelect
            label="Customer Pays Into"
            value={formik.values.bankAccountId}
            onChange={(id) => formik.setFieldValue("bankAccountId", id)}
            helperText="Printed on the invoice for the customer to pay into"
          />

          {templateOptions.length > 1 ? (
            <CustomSelect
              label="Template"
              options={templateOptions}
              value={[formik.values.templateId || ORG_DEFAULT_TEMPLATE]}
              onChange={(opt: { value: string[] }) => {
                const id = opt?.value?.[0];
                formik.setFieldValue(
                  "templateId",
                  id === ORG_DEFAULT_TEMPLATE ? "" : (id ?? ""),
                );
              }}
              helperText="How this invoice looks"
            />
          ) : null}
        </Stack>
      </Grid>

      <InvoiceNumberConfigModal
        open={showConfig}
        onClose={() => setShowConfig(false)}
        onApplyNumber={(num) => formik.setFieldValue("invoiceNumber", num)}
      />
    </>
  );
}
