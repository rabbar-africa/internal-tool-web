import { PlanLimitNotice } from "@/features/billing/components/PlanLock";
import { usePlanAccess } from "@/features/billing/hooks/usePlanAccess";
import { useFormik } from "formik";
import * as Yup from "yup";
import { Button, Dialog, Flex, Grid, Portal, Stack } from "@chakra-ui/react";
import { CustomInput } from "@/components/input/CustomInput";
import { useCreateCustomerMutation } from "@/features/customers/api/query";
import type { ICustomer } from "@/shared/interface/customer";
import { MAX_LENGTH, TOO_LONG } from "@/shared/constants/input-limits";

interface InspectionAddCustomerModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (customer?: ICustomer) => void;
}

const validationSchema = Yup.object({
  firstName: Yup.string()
    .required("First name is required")
    .max(MAX_LENGTH.personName, TOO_LONG),
  lastName: Yup.string()
    .required("Last name is required")
    .max(MAX_LENGTH.personName, TOO_LONG),
  phone: Yup.string().max(MAX_LENGTH.phone, TOO_LONG),
  email: Yup.string().email("Invalid email").max(MAX_LENGTH.email, TOO_LONG),
});

export function InspectionAddCustomerModal({
  open,
  onClose,
  onSave,
}: InspectionAddCustomerModalProps) {
  const { mutateAsync, isPending } = useCreateCustomerMutation();
  const { isAtLimit } = usePlanAccess();

  const formik = useFormik({
    initialValues: {
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
    },
    validationSchema,
    onSubmit: async (values, { resetForm }) => {
      const result = await mutateAsync({
        firstName: values.firstName,
        lastName: values.lastName,
        displayName: `${values.firstName} ${values.lastName}`,
        phone: values.phone,
        email: values.email,
        type: "individual",
        stage: "CUSTOMER",
        country: "Nigeria",
      });
      // createCustomer returns response.data which is the ICustomer object
      onSave(result.data);
      resetForm();
    },
  });

  const handleClose = () => {
    formik.resetForm();
    onClose();
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={({ open: o }) => {
        if (!o) handleClose();
      }}
      placement="center"
      motionPreset="slide-in-bottom"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content maxW="400px">
            <Dialog.Header borderBottomWidth="1px" borderColor="gray.75" pb="4">
              <Dialog.Title fontSize="16px" fontWeight="600" color="gray.500">
                Add New Customer
              </Dialog.Title>
            </Dialog.Header>

            <form
              onSubmit={(event) => {
                // The modal opens over another form (the inspection): its
                // submit must not reach that one.
                event.stopPropagation();
                formik.handleSubmit(event);
              }}
            >
              <Dialog.Body py="5">
                <Stack gap="4">
                  <PlanLimitNotice limit="customers" />
                  <Grid templateColumns="1fr 1fr" gap="4">
                    <CustomInput
                      label="First Name"
                      required
                      name="firstName"
                      value={formik.values.firstName}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      placeholder="e.g. Emeka"
                      maxLength={MAX_LENGTH.personName}
                      error={
                        formik.touched.firstName && formik.errors.firstName
                          ? formik.errors.firstName
                          : undefined
                      }
                    />
                    <CustomInput
                      label="Last Name"
                      required
                      name="lastName"
                      value={formik.values.lastName}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      placeholder="e.g. Okafor"
                      maxLength={MAX_LENGTH.personName}
                      error={
                        formik.touched.lastName && formik.errors.lastName
                          ? formik.errors.lastName
                          : undefined
                      }
                    />
                  </Grid>

                  <CustomInput
                    label="Phone"
                    name="phone"
                    value={formik.values.phone}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="e.g. +234 801 234 5678"
                    maxLength={MAX_LENGTH.phone}
                    error={
                      formik.touched.phone && formik.errors.phone
                        ? formik.errors.phone
                        : undefined
                    }
                  />

                  <CustomInput
                    label="Email"
                    type="email"
                    name="email"
                    value={formik.values.email}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="e.g. emeka@example.com"
                    maxLength={MAX_LENGTH.email}
                    error={
                      formik.touched.email && formik.errors.email
                        ? formik.errors.email
                        : undefined
                    }
                  />
                </Stack>
              </Dialog.Body>

              <Dialog.Footer borderTopWidth="1px" borderColor="gray.75" pt="4">
                <Flex gap="3" justify="flex-end">
                  <Button
                    variant="outline"
                    onClick={handleClose}
                    disabled={isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    loading={isPending}
                    loadingText="Saving..."
                    disabled={isAtLimit("customers")}
                  >
                    Add Customer
                  </Button>
                </Flex>
              </Dialog.Footer>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
