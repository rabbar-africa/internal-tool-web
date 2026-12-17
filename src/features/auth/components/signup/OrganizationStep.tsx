import { useRef, useState } from "react";
import { pixelEnabled, signupMarketing } from "@/lib/meta-pixel";
import { readConsent } from "@/lib/consent";
import { REPLAY_BLOCK, REPLAY_MASK, track } from "@/lib/analytics";
import {
  Box,
  Button,
  Flex,
  Grid,
  Image,
  Link as ChakraLink,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { CustomCheckbox, CustomInput } from "@/components/input";
import {
  DATA_PROCESSING_URL,
  PRIVACY_URL,
  TERMS_URL,
} from "@/shared/constants/legal";
import { EyeIcon, EyeOff } from "@/assets/custom";
import { useRegisterMutation } from "../../api";
import { useUploadOrganizationLogo } from "@/features/settings/api";
import type { RegisterPayload } from "../../api/types";
import { getErrorMessage } from "@/utils/handle-error";
import { RouteConstants } from "@/shared/constants/routes";
import { MAX_LENGTH, TOO_LONG } from "@/shared/constants/input-limits";
import { signupError } from "../../utils/signup-errors";

// const CURRENCY_OPTIONS = [
//   { label: "Nigerian Naira (NGN)", value: "NGN" },
//   { label: "US Dollar (USD)", value: "USD" },
//   { label: "British Pound (GBP)", value: "GBP" },
//   { label: "Euro (EUR)", value: "EUR" },
//   { label: "Ghanaian Cedi (GHS)", value: "GHS" },
//   { label: "Kenyan Shilling (KES)", value: "KES" },
// ];

const validationSchema = Yup.object({
  name: Yup.string()
    .trim()
    .required("Company name is required")
    .max(MAX_LENGTH.name, TOO_LONG),
  email: Yup.string()
    .trim()
    .email("Enter a valid email")
    .required("Email is required")
    .max(MAX_LENGTH.email, TOO_LONG),
  phone: Yup.string()
    .trim()
    .required("Phone is required")
    .max(MAX_LENGTH.phone, TOO_LONG),
  ownerFirstName: Yup.string()
    .trim()
    .required("First name is required")
    .max(MAX_LENGTH.personName, TOO_LONG),
  ownerLastName: Yup.string()
    .trim()
    .required("Last name is required")
    .max(MAX_LENGTH.personName, TOO_LONG),
  ownerPassword: Yup.string()
    .min(8, "At least 8 characters")
    .max(MAX_LENGTH.password, TOO_LONG)
    .required("Password is required"),
  promoCode: Yup.string().trim().max(MAX_LENGTH.promoCode, TOO_LONG),
  acceptTerms: Yup.boolean().oneOf(
    [true],
    "Please accept the Terms, Privacy Policy and Data Processing Terms to continue",
  ),
});

// Derive a URL-safe slug from the org name, with a random fallback.
const slugify = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || Math.random().toString(36).slice(2, 8);

interface OrganizationStepProps {
  onCompleted: (ownerEmail: string) => void;
}

export function OrganizationStep({ onCompleted }: OrganizationStepProps) {
  const [showPassword, setShowPassword] = useState(false);
  // Collapsed by default so the promo field adds nothing to a normal signup.
  const [showPromo, setShowPromo] = useState(false);
  // Why the last attempt was refused, shown beside the button (QA bug #4).
  const [submitError, setSubmitError] = useState<{
    message: string;
    signIn: boolean;
  } | null>(null);
  const { mutateAsync, isPending } = useRegisterMutation();
  const { mutateAsync: uploadLogo } = useUploadOrganizationLogo();

  const logoInputRef = useRef<HTMLInputElement>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const clearLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
  };

  const formik = useFormik({
    initialValues: {
      name: "",
      email: "",
      phone: "",
      website: "",
      taxId: "",
      currency: "NGN",
      timezone: "Africa/Lagos",
      ownerFirstName: "",
      ownerLastName: "",
      ownerPassword: "",
      promoCode: "",
      // Never pre-ticked: acceptance has to be the owner's own action.
      acceptTerms: false,
    },
    validationSchema,
    validateOnChange: false,
    onSubmit: async (values, { setFieldError }) => {
      const payload: RegisterPayload = {
        name: values.name.trim(),
        slug: slugify(values.name),
        // A single email/phone is shared by the org and the owner account.
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        website: values.website || undefined,
        taxId: values.taxId || undefined,
        currency: values.currency || undefined,
        timezone: values.timezone || undefined,
        ownerFirstName: values.ownerFirstName.trim(),
        ownerLastName: values.ownerLastName.trim(),
        ownerEmail: values.email.trim().toLowerCase(),
        ownerPassword: values.ownerPassword,
        ownerPhone: values.phone.trim(),
        promoCode: values.promoCode.trim().toUpperCase() || undefined,
        acceptTerms: true,
        // Cookie choice and the campaign that brought them, for Meta's
        // server-side events (sent only with consent). Only when the Pixel
        // is configured.
        ...(pixelEnabled()
          ? { marketing: signupMarketing(readConsent() === "accepted") }
          : {}),
      };

      setSubmitError(null);
      try {
        await mutateAsync(payload);
      } catch (error) {
        // Shown under the field it is about and beside the button, as well as
        // the global toast: the phone field is far above the button.
        const refusal = signupError(getErrorMessage(error), {
          hasPromo: Boolean(payload.promoCode),
        });
        track("signup_failed", { field: refusal.field ?? "other" });
        if (refusal.field === "promoCode") setShowPromo(true);
        if (refusal.field) setFieldError(refusal.field, refusal.message);
        setSubmitError({
          message: refusal.message,
          signIn: refusal.field === "phone" || refusal.field === "email",
        });
        return;
      }

      // Register persists the auth token, so the org now exists and we're
      // authenticated — upload the logo if one was picked. Non-blocking: a
      // failure shouldn't stop signup (it can be added later in Settings).
      if (logoFile) {
        try {
          await uploadLogo(logoFile);
        } catch {
          // Ignored on purpose — logo is optional.
        }
      }

      onCompleted(payload.ownerEmail);
    },
  });

  return (
    <form onSubmit={formik.handleSubmit}>
      <Stack gap="5">
        <Box>
          <Text fontSize="13px" fontWeight="600" color="gray.500" mb="3">
            Company details
          </Text>
          <Stack gap="4">
            <CustomInput
              label="Company Name"
              required
              name="name"
              value={formik.values.name}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="e.g. Rabbar Africa"
              maxLength={MAX_LENGTH.name}
              error={
                formik.touched.name && formik.errors.name
                  ? formik.errors.name
                  : undefined
              }
              inputProps={{ id: "company" }}
            />

            <CustomInput
              label="Company Email"
              type="email"
              required
              name="email"
              value={formik.values.email}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="you@example.com"
              maxLength={MAX_LENGTH.email}
              error={
                formik.touched.email && formik.errors.email
                  ? formik.errors.email
                  : undefined
              }
            />

            <CustomInput
              label="Phone No (Whatsapp)"
              required
              name="phone"
              value={formik.values.phone}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="+234 800 000 0000"
              maxLength={MAX_LENGTH.phone}
              error={
                formik.touched.phone && formik.errors.phone
                  ? formik.errors.phone
                  : undefined
              }
            />
            {/* <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
              <CustomInput
                label="Website"
                name="website"
                value={formik.values.website}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="https://example.com"
              />
              <CustomInput
                label="Tax ID"
                name="taxId"
                value={formik.values.taxId}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Optional"
              />
            </Grid> */}
            <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
              {/* <CustomSelect
                label="Currency"
                options={CURRENCY_OPTIONS}
                value={
                  formik.values.currency ? [formik.values.currency] : ["NGN"]
                }
                onChange={(opt: { value: string[] }) =>
                  formik.setFieldValue("currency", opt?.value?.[0] ?? "NGN")
                }
              /> */}
              {/* <CustomInput
                label="Timezone"
                name="timezone"
                value={formik.values.timezone}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Africa/Lagos"
              /> */}
            </Grid>

            {/* Company logo — optional. Uploaded right after the org is
                created (see onSubmit). */}
            <Box>
              <Text fontSize="13px" fontWeight="500" color="gray.500" mb="2">
                Organization Logo{" "}
                <Text as="span" color="gray.300" fontWeight="400">
                  (optional)
                </Text>
              </Text>
              <Flex align="center" gap="4">
                <Box
                  w="64px"
                  h="64px"
                  rounded="lg"
                  borderWidth="1px"
                  borderColor="gray.100"
                  bg="gray.50"
                  overflow="hidden"
                  flexShrink={0}
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                >
                  {logoPreview ? (
                    <Image
                      className={REPLAY_BLOCK}
                      src={logoPreview}
                      alt="Logo preview"
                      w="full"
                      h="full"
                      objectFit="contain"
                    />
                  ) : (
                    <Text
                      fontSize="10px"
                      color="gray.300"
                      textAlign="center"
                      px="1"
                    >
                      No logo
                    </Text>
                  )}
                </Box>

                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  style={{ display: "none" }}
                  onChange={handleLogoChange}
                />

                <Stack gap="1.5">
                  <Flex gap="2" wrap="wrap">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => logoInputRef.current?.click()}
                    >
                      {logoPreview ? "Change" : "Upload logo"}
                    </Button>
                    {logoFile && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        color="red.500"
                        onClick={clearLogo}
                      >
                        Remove
                      </Button>
                    )}
                  </Flex>
                  <Text
                    fontSize="11px"
                    color="gray.300"
                    className={logoFile ? REPLAY_MASK : undefined}
                  >
                    {logoFile
                      ? logoFile.name
                      : "PNG, JPG, SVG or WEBP. Shown on invoices."}
                  </Text>
                </Stack>
              </Flex>
            </Box>
          </Stack>
        </Box>

        <Box>
          <Text fontSize="13px" fontWeight="600" color="gray.500" mb="3">
            Owner account
          </Text>
          <Stack gap="4">
            <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
              <CustomInput
                label="First Name"
                required
                name="ownerFirstName"
                value={formik.values.ownerFirstName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="e.g. Emeka"
                maxLength={MAX_LENGTH.personName}
                error={
                  formik.touched.ownerFirstName && formik.errors.ownerFirstName
                    ? formik.errors.ownerFirstName
                    : undefined
                }
              />
              <CustomInput
                label="Last Name"
                required
                name="ownerLastName"
                value={formik.values.ownerLastName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="e.g. Okafor"
                maxLength={MAX_LENGTH.personName}
                error={
                  formik.touched.ownerLastName && formik.errors.ownerLastName
                    ? formik.errors.ownerLastName
                    : undefined
                }
              />
            </Grid>
            <Grid
              templateColumns={{ base: "1fr", sm: "1fr 1fr" }}
              gap="4"
            ></Grid>
            <CustomInput
              label="Password"
              required
              type={showPassword ? "text" : "password"}
              name="ownerPassword"
              value={formik.values.ownerPassword}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="At least 8 characters"
              maxLength={MAX_LENGTH.password}
              error={
                formik.touched.ownerPassword && formik.errors.ownerPassword
                  ? formik.errors.ownerPassword
                  : undefined
              }
              rightElement={
                <Box onClick={() => setShowPassword((p) => !p)}>
                  {showPassword ? (
                    <EyeIcon cursor="pointer" w=".875rem" color="gray.700" />
                  ) : (
                    <EyeOff cursor="pointer" w=".875rem" color="gray.700" />
                  )}
                </Box>
              }
            />
          </Stack>
        </Box>

        <Box>
          {showPromo ? (
            <CustomInput
              label="Promo code"
              name="promoCode"
              value={formik.values.promoCode}
              onChange={(e) =>
                formik.setFieldValue("promoCode", e.target.value.toUpperCase())
              }
              onBlur={formik.handleBlur}
              placeholder="e.g. WELCOME3"
              maxLength={MAX_LENGTH.promoCode}
              helperText="Leave this empty if you don't have one."
              error={
                formik.touched.promoCode && formik.errors.promoCode
                  ? formik.errors.promoCode
                  : undefined
              }
              inputProps={{
                autoComplete: "off",
                autoCapitalize: "characters",
              }}
            />
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              px="0"
              py="1"
              h="auto"
              fontWeight="600"
              onClick={() => setShowPromo(true)}
            >
              Have a promo code?
            </Button>
          )}
        </Box>

        <CustomCheckbox
          checked={formik.values.acceptTerms}
          onCheckedChange={(e: { checked: boolean | "indeterminate" }) =>
            formik.setFieldValue("acceptTerms", e.checked === true)
          }
          // Only while unticked: with validateOnChange off, the error from the
          // last submit lingers after ticking and would keep the box red.
          error={
            formik.submitCount > 0 &&
            !formik.values.acceptTerms &&
            formik.errors.acceptTerms
              ? formik.errors.acceptTerms
              : undefined
          }
        >
          I agree to Rabbar's{" "}
          <LegalLink href={TERMS_URL}>Terms of Service</LegalLink>,{" "}
          <LegalLink href={PRIVACY_URL}>Privacy Policy</LegalLink> and{" "}
          <LegalLink href={DATA_PROCESSING_URL}>
            Data Processing Terms
          </LegalLink>
          .
        </CustomCheckbox>

        {submitError && (
          <Box
            role="alert"
            bg="red.50"
            borderWidth="1px"
            borderColor="red.200"
            rounded="md"
            px="3"
            py="2.5"
          >
            <Text fontSize="13px" color="red.600">
              {submitError.message}
            </Text>
            {submitError.signIn && (
              <ChakraLink
                href={RouteConstants.auth.login.path}
                fontSize="13px"
                fontWeight="600"
                color="primary.300"
                textDecoration="underline"
                mt="1"
              >
                Sign in
              </ChakraLink>
            )}
          </Box>
        )}

        <Button
          type="submit"
          variant="accent"
          width="full"
          loading={isPending || formik.isSubmitting}
          loadingText="Creating account..."
        >
          Create account
        </Button>
      </Stack>
    </form>
  );
}

/** Opens a legal page in a new tab, so the half-filled form isn't lost. */
function LegalLink({ href, children }: { href: string; children: string }) {
  return (
    <ChakraLink
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      color="primary.300"
      fontWeight="600"
      textDecoration="underline"
      // Following the link must not also tick or untick the box.
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </ChakraLink>
  );
}
