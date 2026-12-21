import { useFormik } from "formik";
import * as Yup from "yup";
import { MAX_LENGTH, TOO_LONG } from "@/shared/constants/input-limits";
import { Button, Dialog, Flex, Grid, Portal, Stack } from "@chakra-ui/react";
import { CustomInput } from "@/components/input/CustomInput";
import { CustomSelect } from "@/components/input/CustomSelect";
import { SelectOrTypeField } from "@/components/input/SelectOrTypeField";
import {
  useCreateVehicleMutation,
  useUpdateVehicleMutation,
} from "../../api/query";
import type { Vehicle } from "../../api/service";
import {
  useVehicleMakesQuery,
  useVehicleModelsQuery,
  getYearOptions,
} from "@/lib/nhtsa";

interface AddVehicleModalProps {
  open: boolean;
  onClose: () => void;
  clientId: string;
  /** Existing vehicle to edit; omit to add a new one. */
  vehicle?: Vehicle | null;
  /** Called with the vehicle after a successful save, new or edited. */
  onVehicleSaved?: (vehicle: Vehicle) => void;
}

const validationSchema = Yup.object({
  make: Yup.string()
    .required("Make is required")
    .max(MAX_LENGTH.vehicleDetail, TOO_LONG),
  model: Yup.string()
    .required("Model is required")
    .max(MAX_LENGTH.vehicleDetail, TOO_LONG),
  year: Yup.string(),
  registrationNumber: Yup.string()
    .trim()
    .max(MAX_LENGTH.vehicleNumber, TOO_LONG),
  vin: Yup.string().max(MAX_LENGTH.vehicleNumber, TOO_LONG),
  color: Yup.string().max(MAX_LENGTH.vehicleDetail, TOO_LONG),
});

const YEAR_OPTIONS = getYearOptions();

/**
 * The API wraps the saved vehicle in a { data } envelope: unwrap it before
 * handing it back (otherwise the vehicle's fields are undefined).
 */
const unwrap = (saved: Vehicle) =>
  (saved as unknown as { data?: Vehicle }).data ?? saved;

export function AddVehicleModal({
  open,
  onClose,
  clientId,
  vehicle,
  onVehicleSaved,
}: AddVehicleModalProps) {
  const isEdit = Boolean(vehicle);
  const { mutateAsync: createVehicle, isPending: isCreating } =
    useCreateVehicleMutation();
  const { mutateAsync: updateVehicle, isPending: isUpdating } =
    useUpdateVehicleMutation(vehicle?.id ?? "");
  const isPending = isCreating || isUpdating;
  const { data: makeOptions = [], isLoading: makesLoading } =
    useVehicleMakesQuery();

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      make: vehicle?.make ?? "",
      model: vehicle?.model ?? "",
      year: vehicle?.year ? String(vehicle.year) : "",
      registrationNumber: vehicle?.registrationNumber ?? "",
      vin: vehicle?.vin ?? "",
      color: vehicle?.color ?? "",
    },
    validationSchema,
    onSubmit: async (values) => {
      if (isEdit) {
        const updated = await updateVehicle({
          make: values.make,
          model: values.model,
          // null, not undefined, so clearing a field on edit actually clears it.
          year: values.year ? Number(values.year) : null,
          registrationNumber: values.registrationNumber.trim() || null,
          vin: values.vin || null,
          color: values.color || null,
        });
        onVehicleSaved?.(unwrap(updated));
        onClose();
        return;
      }
      const created = await createVehicle({
        make: values.make,
        model: values.model,
        year: values.year ? Number(values.year) : undefined,
        registrationNumber: values.registrationNumber.trim() || undefined,
        vin: values.vin || undefined,
        color: values.color || undefined,
        clientId,
      });
      onVehicleSaved?.(unwrap(created));
      onClose();
    },
  });

  const { data: modelOptions = [], isLoading: modelsLoading } =
    useVehicleModelsQuery(formik.values.make);

  const handleClose = () => {
    formik.resetForm();
    onClose();
  };

  const handleMakeChange = (make: string) => {
    formik.setFieldValue("make", make);
    formik.setFieldValue("model", ""); // reset model when make changes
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
          <Dialog.Content maxW="480px">
            <Dialog.Header borderBottomWidth="1px" borderColor="gray.75" pb="4">
              <Dialog.Title fontSize="16px" fontWeight="600" color="gray.500">
                {isEdit ? "Edit Vehicle" : "Add Vehicle"}
              </Dialog.Title>
            </Dialog.Header>

            <form
              onSubmit={(event) => {
                // The modal can open over another form (an inspection): its
                // submit must not reach that one.
                event.stopPropagation();
                formik.handleSubmit(event);
              }}
            >
              <Dialog.Body py="5">
                <Stack gap="4">
                  {/* Make — pick from list or type manually */}
                  <SelectOrTypeField
                    label="Make"
                    required
                    name="make"
                    placeholder="Select make..."
                    typePlaceholder="e.g. Toyota"
                    maxLength={MAX_LENGTH.vehicleDetail}
                    options={makeOptions}
                    loading={makesLoading}
                    value={formik.values.make}
                    onChange={handleMakeChange}
                    onBlur={() => formik.setFieldTouched("make", true)}
                    error={
                      formik.touched.make && formik.errors.make
                        ? formik.errors.make
                        : undefined
                    }
                  />

                  {/* Model — pick from list or type manually (needs a make) */}
                  <SelectOrTypeField
                    label="Model"
                    required
                    name="model"
                    placeholder={
                      formik.values.make
                        ? "Select model..."
                        : "Select a make first"
                    }
                    typePlaceholder="e.g. Corolla"
                    maxLength={MAX_LENGTH.vehicleDetail}
                    options={modelOptions}
                    loading={modelsLoading}
                    disabled={!formik.values.make}
                    value={formik.values.model}
                    onChange={(model) => formik.setFieldValue("model", model)}
                    onBlur={() => formik.setFieldTouched("model", true)}
                    error={
                      formik.touched.model && formik.errors.model
                        ? formik.errors.model
                        : undefined
                    }
                  />

                  <Grid templateColumns="1fr 1fr" gap="4">
                    {/* Year */}
                    <CustomSelect
                      label="Year"
                      placeholder="Select year..."
                      // Optional, so let a picked year be tapped again to clear it.
                      rootProps={{ deselectable: true }}
                      options={YEAR_OPTIONS}
                      value={
                        formik.values.year ? [formik.values.year] : undefined
                      }
                      onChange={(opt: { value: string[] }) =>
                        formik.setFieldValue("year", opt?.value?.[0] ?? "")
                      }
                      error={
                        formik.touched.year && formik.errors.year
                          ? formik.errors.year
                          : undefined
                      }
                    />

                    {/* Color */}
                    <CustomInput
                      label="Color"
                      name="color"
                      maxLength={MAX_LENGTH.vehicleDetail}
                      error={
                        formik.touched.color && formik.errors.color
                          ? formik.errors.color
                          : undefined
                      }
                      value={formik.values.color}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      placeholder="e.g. Silver"
                    />
                  </Grid>

                  {/* Plate number */}
                  <CustomInput
                    label="Plate Number"
                    name="registrationNumber"
                    maxLength={MAX_LENGTH.vehicleNumber}
                    value={formik.values.registrationNumber}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="e.g. ABC 123 XY"
                    error={
                      formik.touched.registrationNumber &&
                      formik.errors.registrationNumber
                        ? formik.errors.registrationNumber
                        : undefined
                    }
                  />

                  {/* Chassis number (VIN): government fleets go by it */}
                  <CustomInput
                    label="Chassis No. (VIN)"
                    name="vin"
                    maxLength={MAX_LENGTH.vehicleNumber}
                    error={
                      formik.touched.vin && formik.errors.vin
                        ? formik.errors.vin
                        : undefined
                    }
                    value={formik.values.vin}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder="Vehicle Identification Number (optional)"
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
                  >
                    {isEdit ? "Save Changes" : "Add Vehicle"}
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
