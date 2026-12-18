import { REPLAY_SAFE } from "@/lib/analytics";
import { useEffect } from "react";
import {
  Box,
  Button,
  Card,
  Flex,
  Grid,
  HStack,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { MAX_LENGTH, TOO_LONG } from "@/shared/constants/input-limits";
import { CustomInput } from "@/components/input/CustomInput";
import { CustomSelect } from "@/components/input/CustomSelect";
import type { CustomerType } from "@/shared/interface/customer";
import { phoneField } from "@/utils/phone";
import { dobField, todayIso } from "@/utils/date-of-birth";
import { NameChangeNote } from "./NameChangeNote";

export interface CustomerFormValues {
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
  phone: string;
  /** YYYY-MM-DD, or "" for none. */
  dob: string;
  /** Tax identification number, or "" for none. */
  taxId: string;
  type: string;
  stage: string;
  address: string;
  city: string;
  state: string;
  country: string;
}

export const DEFAULT_CUSTOMER_FORM_VALUES: CustomerFormValues = {
  firstName: "",
  lastName: "",
  displayName: "",
  email: "",
  phone: "",
  dob: "",
  taxId: "",
  type: "individual",
  stage: "CUSTOMER",
  address: "",
  city: "",
  state: "",
  country: "Nigeria",
};

const validationSchema = Yup.object({
  firstName: Yup.string()
    .required("First name is required")
    .max(MAX_LENGTH.personName, TOO_LONG),
  lastName: Yup.string()
    .required("Last name is required")
    .max(MAX_LENGTH.personName, TOO_LONG),
  displayName: Yup.string().required("Display name is required"),
  email: Yup.string().email("Invalid email").max(MAX_LENGTH.email, TOO_LONG),
  taxId: Yup.string()
    .matches(/^[A-Za-z0-9\s-]*$/, "Only letters, digits and dashes")
    .max(MAX_LENGTH.taxId, TOO_LONG),
  type: Yup.string().required("Customer type is required"),
  stage: Yup.string().required("Stage is required"),
  address: Yup.string().max(MAX_LENGTH.address, TOO_LONG),
  city: Yup.string().max(MAX_LENGTH.place, TOO_LONG),
  state: Yup.string().max(MAX_LENGTH.place, TOO_LONG),
  country: Yup.string().max(MAX_LENGTH.place, TOO_LONG),
});

const TYPE_OPTIONS: { label: string; value: CustomerType }[] = [
  { label: "Individual", value: "individual" },
  { label: "Company / Business", value: "company" },
];

const STAGE_OPTIONS = [
  { label: "Prospect", value: "PROSPECT" },
  { label: "Lead", value: "LEAD" },
  { label: "Customer", value: "CUSTOMER" },
  { label: "Returning Customer", value: "RETURNING_CUSTOMER" },
  { label: "Inactive", value: "INACTIVE" },
];

interface CustomerFormProps {
  mode: "create" | "edit";
  initialValues: CustomerFormValues;
  submitting: boolean;
  onSubmit: (values: CustomerFormValues) => void | Promise<void>;
  /** Whether the form has unsaved changes, for the leave dialog. */
  onDirtyChange?: (dirty: boolean) => void;
  onCancel: () => void;
}

function sectionHeader(num: number, title: string, subtitle?: string) {
  return (
    <HStack gap="2" className={REPLAY_SAFE}>
      <Flex
        w="8"
        h="8"
        bg="primary.50"
        rounded="lg"
        align="center"
        justify="center"
      >
        <Text color="primary.300" fontSize="sm" fontWeight="600">
          {num}
        </Text>
      </Flex>
      <Box>
        <Text fontWeight="600" color="gray.500" fontSize=".875rem">
          {title}
        </Text>
        {subtitle && (
          <Text textStyle="xs" color="gray.200">
            {subtitle}
          </Text>
        )}
      </Box>
    </HStack>
  );
}

export function CustomerForm({
  mode,
  initialValues,
  submitting,
  onSubmit,
  onDirtyChange,
  onCancel,
}: CustomerFormProps) {
  const isEdit = mode === "edit";
  const submitLabel = isEdit ? "Save Changes" : "Add Customer";

  const formik = useFormik({
    enableReinitialize: true,
    initialValues,
    validationSchema: validationSchema.shape({
      phone: phoneField(initialValues.phone).max(MAX_LENGTH.phone, TOO_LONG),
      dob: dobField(initialValues.dob),
    }),
    onSubmit,
  });

  // Tells the page there are unsaved changes ("Leave this …?").
  useEffect(() => {
    onDirtyChange?.(formik.dirty);
  }, [formik.dirty, onDirtyChange]);

  const { values, errors, touched, handleChange, handleBlur, setFieldValue } =
    formik;

  const hasName =
    values.firstName.trim().length > 0 && values.lastName.trim().length > 0;

  const displayNameOptions = hasName
    ? [
        {
          label: `${values.firstName} ${values.lastName}`,
          value: `${values.firstName} ${values.lastName}`,
        },
        {
          label: `${values.lastName} ${values.firstName}`,
          value: `${values.lastName} ${values.firstName}`,
        },
        ...(values.displayName &&
        values.displayName !== `${values.firstName} ${values.lastName}` &&
        values.displayName !== `${values.lastName} ${values.firstName}`
          ? [{ label: values.displayName, value: values.displayName }]
          : []),
      ]
    : [];

  const syncDisplayName = (first: string, last: string) => {
    if (first && last) {
      setFieldValue("displayName", `${first} ${last}`);
    } else {
      setFieldValue("displayName", "");
    }
  };

  const handleFirstNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleChange(e);
    syncDisplayName(e.target.value.trim(), values.lastName.trim());
  };

  const handleLastNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleChange(e);
    syncDisplayName(values.firstName.trim(), e.target.value.trim());
  };

  return (
    <form onSubmit={formik.handleSubmit}>
      <Stack gap="5">
        {/* Section 1: Basic Info */}
        <Card.Root borderWidth="1px" borderColor="gray.75" shadow="none">
          <Card.Header pb="0">
            {sectionHeader(1, "Basic Information", "Customer contact details")}
          </Card.Header>
          <Card.Body>
            <Stack gap="4">
              <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
                <CustomInput
                  label="First Name"
                  required
                  name="firstName"
                  maxLength={MAX_LENGTH.personName}
                  value={values.firstName}
                  onChange={handleFirstNameChange}
                  onBlur={handleBlur}
                  placeholder="e.g. Emeka"
                  error={
                    touched.firstName && errors.firstName
                      ? errors.firstName
                      : undefined
                  }
                />
                <CustomInput
                  label="Last Name"
                  required
                  name="lastName"
                  maxLength={MAX_LENGTH.personName}
                  value={values.lastName}
                  onChange={handleLastNameChange}
                  onBlur={handleBlur}
                  placeholder="e.g. Okafor"
                  error={
                    touched.lastName && errors.lastName
                      ? errors.lastName
                      : undefined
                  }
                />
              </Grid>

              <CustomSelect
                label="Display Name"
                required
                options={displayNameOptions}
                placeholder={
                  hasName
                    ? "Select name format..."
                    : "Enter first & last name first"
                }
                value={values.displayName ? [values.displayName] : undefined}
                onChange={(opt: { value: string[] }) => {
                  setFieldValue("displayName", opt?.value?.[0] ?? "");
                }}
                disabled={!hasName}
                error={
                  touched.displayName && errors.displayName
                    ? errors.displayName
                    : undefined
                }
              />

              {isEdit && (
                <NameChangeNote initial={initialValues} current={values} />
              )}

              <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
                <CustomSelect
                  label="Customer Type"
                  required
                  options={TYPE_OPTIONS}
                  placeholder="Select type..."
                  value={values.type ? [values.type] : undefined}
                  onChange={(opt: { value: string[] }) => {
                    setFieldValue("type", opt?.value?.[0] ?? "");
                  }}
                  error={touched.type && errors.type ? errors.type : undefined}
                />
                <CustomSelect
                  label="Stage"
                  required
                  options={STAGE_OPTIONS}
                  placeholder="Select stage..."
                  value={values.stage ? [values.stage] : undefined}
                  onChange={(opt: { value: string[] }) => {
                    setFieldValue("stage", opt?.value?.[0] ?? "");
                  }}
                  error={
                    touched.stage && errors.stage ? errors.stage : undefined
                  }
                />
              </Grid>

              <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
                <CustomInput
                  label="Email Address"
                  type="email"
                  name="email"
                  maxLength={MAX_LENGTH.email}
                  value={values.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="e.g. emeka@company.com"
                  error={
                    touched.email && errors.email ? errors.email : undefined
                  }
                />
                <CustomInput
                  label="Phone Number"
                  name="phone"
                  maxLength={MAX_LENGTH.phone}
                  value={values.phone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="e.g. +234 801 234 5678"
                  error={
                    touched.phone && errors.phone ? errors.phone : undefined
                  }
                />
              </Grid>

              <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
                <CustomInput
                  label="Date of Birth"
                  type="date"
                  name="dob"
                  value={values.dob}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={touched.dob && errors.dob ? errors.dob : undefined}
                  inputProps={{ max: todayIso() }}
                />
                <CustomInput
                  label="TIN (optional)"
                  name="taxId"
                  maxLength={MAX_LENGTH.taxId}
                  value={values.taxId}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="e.g. 12345678-0001"
                  helperText="Printed under Bill To on invoices"
                  error={
                    touched.taxId && errors.taxId ? errors.taxId : undefined
                  }
                />
              </Grid>
            </Stack>
          </Card.Body>
        </Card.Root>

        {/* Section 2: Address */}
        <Card.Root borderWidth="1px" borderColor="gray.75" shadow="none">
          <Card.Header pb="0">
            {sectionHeader(2, "Address", "Optional location information")}
          </Card.Header>
          <Card.Body>
            <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
              <Box gridColumn={{ sm: "1 / -1" }}>
                <CustomInput
                  label="Street Address"
                  name="address"
                  maxLength={MAX_LENGTH.address}
                  error={
                    touched.address && errors.address
                      ? errors.address
                      : undefined
                  }
                  value={values.address}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="e.g. 12 Allen Avenue"
                />
              </Box>
              <CustomInput
                label="City"
                name="city"
                maxLength={MAX_LENGTH.place}
                error={touched.city && errors.city ? errors.city : undefined}
                value={values.city}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. Lagos"
              />
              <CustomInput
                label="State"
                name="state"
                maxLength={MAX_LENGTH.place}
                error={touched.state && errors.state ? errors.state : undefined}
                value={values.state}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. Lagos State"
              />
              <CustomInput
                label="Country"
                name="country"
                maxLength={MAX_LENGTH.place}
                value={values.country}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. Nigeria"
                error={
                  touched.country && errors.country ? errors.country : undefined
                }
              />
            </Grid>
          </Card.Body>
        </Card.Root>

        <Flex justify="flex-end" gap="3">
          <Button variant="outline" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} loadingText="Saving...">
            {submitLabel}
          </Button>
        </Flex>
      </Stack>
    </form>
  );
}

/** A TIN as the API keeps it: no spaces, upper case. */
export const cleanCustomerTin = (value: string) =>
  value.replace(/\s+/g, "").toUpperCase();
