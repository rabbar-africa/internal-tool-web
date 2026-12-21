import {
  Box,
  Card,
  Flex,
  Grid,
  GridItem,
  HStack,
  IconButton,
  Text,
} from "@chakra-ui/react";
import { CustomInput, CustomNumberInput } from "@/components/input";
import { MAX_MILEAGE } from "../../constants/limits";
import { MAX_LENGTH } from "@/shared/constants/input-limits";
import { PencilSimpleIcon, PoliceCarIcon } from "@/assets/custom";
import { AddVehicleModal } from "@/features/customers/components/customer-detail/AddVehicleModal";
import { usePermissions } from "@/hooks/usePermissions";
import type { InspectionFormApi } from "./useInspectionForm";

function ReadOnlyField({ label, value }: { label: string; value?: string }) {
  return (
    <Box>
      <Text
        mb=".375rem"
        textStyle="tiny-semibold"
        color="gray.300"
        textTransform="uppercase"
        letterSpacing="0.04em"
      >
        {label}
      </Text>
      <Text
        fontSize="0.875rem"
        color={value ? "gray.500" : "gray.200"}
        fontWeight="500"
        wordBreak="break-word"
      >
        {value || "—"}
      </Text>
    </Box>
  );
}

export function VehicleInfoSection({ form }: { form: InspectionFormApi }) {
  const {
    formik,
    selectedVehicle,
    editVehicleOpen,
    setEditVehicleOpen,
    handleVehicleEdited,
  } = form;
  const { canUpdate } = usePermissions();
  // Older inspections can name a vehicle that isn't in the customer's list.
  const mayEditVehicle = Boolean(selectedVehicle) && canUpdate("vehicles");
  const { values, errors, touched, handleChange, handleBlur, setFieldValue } =
    formik;

  const vehicleYear = selectedVehicle?.year ? String(selectedVehicle.year) : "";

  return (
    <Card.Root borderColor="gray.75" shadow="none" borderWidth="1px">
      <Card.Header pb="0">
        <HStack gap="2">
          <Flex
            w="8"
            h="8"
            bg="primary.50"
            rounded="lg"
            align="center"
            justify="center"
          >
            <PoliceCarIcon color="var(--chakra-colors-primary-300)" />
          </Flex>
          <Box>
            <Text fontWeight="600" color="gray.500" fontSize=".875rem">
              Inspection Details
            </Text>
            <Text textStyle="xs" color="gray.200">
              Vehicle details come from the selected vehicle
            </Text>
          </Box>
        </HStack>
      </Card.Header>
      <Card.Body>
        {values.vehicleId ? (
          <Flex
            mb="5"
            p="4"
            gap="3"
            align="start"
            rounded="lg"
            borderWidth="1px"
            borderColor="gray.50"
            bg="gray.50/50"
          >
            <Grid
              flex="1"
              minW="0"
              templateColumns={{
                base: "1fr 1fr",
                sm: "repeat(3, 1fr)",
                lg: "repeat(4, 1fr) 1.6fr",
              }}
              gap="4"
            >
              <ReadOnlyField label="Vehicle" value={values.vehicleName} />
              <ReadOnlyField
                label="Plate Number"
                value={values.vehicleNumber}
              />
              <ReadOnlyField label="Color" value={values.vehicleColor} />
              <ReadOnlyField label="Year" value={vehicleYear} />
              {/* 17 characters: a full row on phones, a wider column on desktop */}
              <GridItem colSpan={{ base: 2, lg: 1 }}>
                <ReadOnlyField
                  label="Chassis No. (VIN)"
                  value={selectedVehicle?.vin ?? ""}
                />
              </GridItem>
            </Grid>
            {mayEditVehicle && (
              <IconButton
                type="button"
                aria-label="Edit vehicle"
                title="Edit vehicle"
                variant="ghost"
                size="xs"
                color="gray.300"
                _hover={{ bg: "primary.50", color: "primary.300" }}
                onClick={() => setEditVehicleOpen(true)}
              >
                <PencilSimpleIcon boxSize="4" />
              </IconButton>
            )}
          </Flex>
        ) : (
          <Box
            mb="5"
            p="4"
            rounded="lg"
            borderWidth="1px"
            borderStyle="dashed"
            borderColor="gray.100"
            bg="gray.50/40"
          >
            <Text fontSize="0.8rem" color="gray.300">
              Select a vehicle above to see its details here.
            </Text>
          </Box>
        )}

        <Grid
          templateColumns={{ base: "1fr", sm: "1fr 1fr", lg: "repeat(3, 1fr)" }}
          gap="4"
        >
          <GridItem>
            <CustomNumberInput
              label="Mileage (km)"
              placeholder="e.g. 85,000"
              name="mileage"
              precision={0}
              min={0}
              max={MAX_MILEAGE}
              allowNegative={false}
              value={values.mileage}
              onValueChange={(raw) => void setFieldValue("mileage", raw)}
              onBlur={handleBlur}
              helperText="The odometer reading at this inspection"
              error={
                touched.mileage && errors.mileage ? errors.mileage : undefined
              }
              inputProps={{ inputMode: "numeric" }}
            />
          </GridItem>
          <GridItem>
            <CustomInput
              label="Technician Name"
              placeholder="e.g. John Doe"
              maxLength={MAX_LENGTH.name}
              name="technicianName"
              value={values.technicianName}
              onChange={handleChange}
              onBlur={handleBlur}
              error={
                touched.technicianName && errors.technicianName
                  ? errors.technicianName
                  : undefined
              }
            />
          </GridItem>
          <GridItem>
            <CustomInput
              label="Inspection Date"
              type="date"
              required
              name="inspectionDate"
              value={values.inspectionDate}
              onChange={handleChange}
              onBlur={handleBlur}
              error={
                touched.inspectionDate && errors.inspectionDate
                  ? errors.inspectionDate
                  : undefined
              }
            />
          </GridItem>
        </Grid>
      </Card.Body>

      {selectedVehicle && (
        <AddVehicleModal
          open={editVehicleOpen}
          onClose={() => setEditVehicleOpen(false)}
          clientId={selectedVehicle.clientId}
          vehicle={selectedVehicle}
          onVehicleSaved={handleVehicleEdited}
        />
      )}
    </Card.Root>
  );
}
