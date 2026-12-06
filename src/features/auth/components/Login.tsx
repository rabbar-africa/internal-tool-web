import { Head } from "@/components/seo/head";
import { CustomInput } from "@/components/input";
import { EyeIcon, EyeOff, Lock, Mail } from "@/assets/custom";
import { Box, Button, Text, chakra } from "@chakra-ui/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useLoginMutation } from "../api";
import { RouteConstants } from "@/shared/constants/routes";
import { MAX_LENGTH, TOO_LONG } from "@/shared/constants/input-limits";
import { takeSignOutReason } from "@/utils/session";

const loginSchema = Yup.object({
  email: Yup.string()
    .trim()
    .email("Enter a valid email")
    .required("Email is required")
    .max(MAX_LENGTH.email, TOO_LONG),
  password: Yup.string()
    .required("Password is required")
    .max(MAX_LENGTH.password, TOO_LONG),
});

export function Login() {
  const [showPassword, setShowPassword] = useState(false);
  // Why they were signed out, when the API ended the session (read once).
  const [signedOutBecause] = useState(takeSignOutReason);
  const loginMutation = useLoginMutation();

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
    },
    validationSchema: loginSchema,
    validateOnChange: false,
    validateOnBlur: true,
    onSubmit: (values) => {
      loginMutation.mutate({
        // Normalize to guard against mobile keyboards that auto-capitalize.
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
    },
  });

  return (
    <>
      <Head title="Login" description="Login to your account" />

      <Box w="100%" maxW="26rem">
        <Text
          fontSize="1.75rem"
          lineHeight="1.2"
          fontWeight="700"
          letterSpacing="-0.02em"
          color="primary.500"
        >
          Welcome back
        </Text>
        <Text mt="0.625rem" fontSize="0.9375rem" color="gray.300">
          Sign in to pick up where your business left off.
        </Text>

        {signedOutBecause && (
          <Box
            mt="1.5rem"
            px="4"
            py="3"
            rounded="md"
            bg="orange.50"
            borderWidth="1px"
            borderColor="orange.200"
            role="status"
            data-testid="signed-out-reason"
          >
            <Text fontSize="0.875rem" color="black">
              {signedOutBecause}
            </Text>
          </Box>
        )}

        <chakra.form mt="2.25rem" onSubmit={formik.handleSubmit}>
          <CustomInput
            label="Email"
            placeholder="you@business.com"
            maxLength={MAX_LENGTH.email}
            required={true}
            disabled={loginMutation.isPending}
            error={formik.touched.email ? formik.errors.email : undefined}
            inputProps={{
              name: "email",
              type: "email",
              autoComplete: "email",
              value: formik.values.email,
              onChange: formik.handleChange,
              onBlur: formik.handleBlur,
            }}
            leftElement={<Mail w={".875rem"} color={"gray.300"} />}
          />

          <Box mt="1.25rem">
            <CustomInput
              label="Password"
              placeholder="Enter your password"
              maxLength={MAX_LENGTH.password}
              type={showPassword ? "text" : "password"}
              required={true}
              disabled={loginMutation.isPending}
              error={
                formik.touched.password ? formik.errors.password : undefined
              }
              inputProps={{
                name: "password",
                autoComplete: "current-password",
                value: formik.values.password,
                onChange: formik.handleChange,
                onBlur: formik.handleBlur,
              }}
              leftElement={<Lock w={".75rem"} color={"gray.300"} />}
              rightElement={
                <chakra.button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  display="flex"
                >
                  {showPassword ? (
                    <EyeIcon
                      cursor={"pointer"}
                      w={".875rem"}
                      color={"gray.300"}
                    />
                  ) : (
                    <EyeOff
                      cursor={"pointer"}
                      w={".875rem"}
                      color={"gray.300"}
                    />
                  )}
                </chakra.button>
              }
            />
          </Box>

          <Text
            fontSize="0.8125rem"
            textAlign="right"
            mt="0.75rem"
            color="primary.300"
            fontWeight="600"
            asChild
          >
            <Link to={RouteConstants.auth.resetPassword.path}>
              Forgot password?
            </Link>
          </Text>

          <Button
            mt="1.75rem"
            width="full"
            type="submit"
            variant="accent"
            loading={loginMutation.isPending}
            loadingText="Signing in..."
            disabled={loginMutation.isPending}
          >
            Sign in
          </Button>

          <Text
            fontSize="0.875rem"
            textAlign="center"
            mt="1.75rem"
            color="gray.300"
          >
            New to Rabbar?{" "}
            <Text asChild color="primary.300" fontWeight="600">
              <Link to={RouteConstants.auth.signup.path}>
                Create an account
              </Link>
            </Text>
          </Text>
        </chakra.form>
      </Box>
    </>
  );
}
