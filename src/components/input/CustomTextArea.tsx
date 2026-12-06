import type { CustomTextareaProps } from "@/shared/interface/input";
import React from "react";
import { Field, Flex, Textarea } from "@chakra-ui/react";
import { MAX_LENGTH } from "@/shared/constants/input-limits";
import { CharacterCount } from "./CharacterCount";

export const CustomTextArea: React.FC<CustomTextareaProps> = ({
  label,
  placeholder,
  helperText,
  required = false,
  disabled = false,
  variant = "outline",
  size = "md",
  error,
  rows = 4,
  resize = "vertical",
  labelProps,
  textAreaProps,
  value,
  onChange,
  onBlur,
  name,
  maxLength,
  ...props
}) => {
  // Every text field has a limit; a form sets its own from MAX_LENGTH.
  const max = textAreaProps?.maxLength ?? maxLength ?? MAX_LENGTH.multiLine;
  return (
    <Field.Root
      gap={0}
      required={required}
      invalid={!!error}
      disabled={disabled}
    >
      {label && (
        <Field.Label
          mb={".625rem"}
          textStyle={"tiny-semibold"}
          color={"gray.300"}
          {...labelProps}
        >
          {label}
          {required && <Field.RequiredIndicator color={"error.300"} />}
        </Field.Label>
      )}
      <Textarea
        placeholder={placeholder}
        variant={variant}
        borderColor={"gray.50"}
        rounded={".625rem"}
        size={size}
        rows={rows}
        color={"gray.500"}
        resize={resize}
        p="16px"
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        _placeholder={{
          textStyle: "tiny-regular",
          // ...inputProps?._placeholder,
          color: "gray.100",
        }}
        {...props}
        {...textAreaProps}
        maxLength={max}
      />
      <Flex align="flex-start">
        {error && (
          <Field.ErrorText mt={".25rem"} fontSize={".625rem"}>
            {error}
          </Field.ErrorText>
        )}
        {helperText && !error && (
          <Field.HelperText mt={".25rem"} fontSize={".625rem"}>
            {helperText}
          </Field.HelperText>
        )}
        <CharacterCount value={value ?? textAreaProps?.value} max={max} />
      </Flex>
    </Field.Root>
  );
};
