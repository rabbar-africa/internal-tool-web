import { useEffect, useRef, useState } from "react";
import {
  Box,
  Card,
  Flex,
  Grid,
  HStack,
  IconButton,
  Image,
  Spinner,
  Text,
  chakra,
} from "@chakra-ui/react";
import { CameraIcon, PlusIcon, XIcon } from "@/assets/custom";
import { toaster } from "@/components/ui";
import { photoThumbnail } from "@/utils/photo-url";
import { shrinkImage } from "@/utils/shrink-image";
import { MAX_INSPECTION_PHOTOS } from "../../constants/limits";
import type { NewPhoto } from "./inspection-form.types";
import type { InspectionFormApi } from "./useInspectionForm";

/** What the API takes per photo. */
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const tileProps = {
  position: "relative",
  aspectRatio: "1",
  rounded: "lg",
  overflow: "hidden",
  bg: "gray.50",
} as const;

/**
 * General photos of the vehicle, several at a time. Each is made smaller on
 * the device and shown straight away, but nothing is uploaded until the
 * inspection is saved: the photos go with it in one request, so a photo that
 * fails leaves nothing half saved. They go on the PDF report.
 */
export function PhotosSection({ form }: { form: InspectionFormApi }) {
  const { formik, setPreparingPhotos, savedThumbnails } = form;
  const photos = formik.values.photos;
  const newPhotos = formik.values.newPhotos;
  const inputRef = useRef<HTMLInputElement>(null);
  // Photos being made smaller, shown as spinners.
  const [preparing, setPreparing] = useState<number[]>([]);
  const nextId = useRef(0);

  // Photos are made ready one by one, before the form re-renders: each adds
  // to the latest list, not the one this render saw.
  const newRef = useRef(newPhotos);
  newRef.current = newPhotos;
  const setNewPhotos = (next: NewPhoto[]) => {
    newRef.current = next;
    void formik.setFieldValue("newPhotos", next);
  };

  // Previews are object URLs: free them when the form closes.
  useEffect(
    () => () => newRef.current.forEach((p) => URL.revokeObjectURL(p.preview)),
    [],
  );

  const room =
    MAX_INSPECTION_PHOTOS - photos.length - newPhotos.length - preparing.length;

  const prepare = async (file: File) => {
    const id = nextId.current++;
    setPreparing((list) => [...list, id]);
    setPreparingPhotos((count) => count + 1);
    try {
      const small = await shrinkImage(file);
      if (!ACCEPTED_TYPES.includes(small.type)) {
        throw new Error(
          `${file.name} can't be used. Choose a JPEG or PNG photo.`,
        );
      }
      if (small.size > MAX_FILE_BYTES) {
        throw new Error(`${file.name} is over 10 MB`);
      }
      setNewPhotos([
        ...newRef.current,
        { id, file: small, preview: URL.createObjectURL(small) },
      ]);
    } catch (error) {
      toaster.create({
        title: "A photo couldn't be added",
        description: (error as Error).message || "Please try another photo.",
        type: "error",
      });
    } finally {
      setPreparing((list) => list.filter((p) => p !== id));
      setPreparingPhotos((count) => count - 1);
    }
  };

  const removeNew = (photo: NewPhoto) => {
    URL.revokeObjectURL(photo.preview);
    setNewPhotos(newRef.current.filter((p) => p.id !== photo.id));
  };

  const onPick = (files: FileList | null) => {
    const chosen = Array.from(files ?? []).filter((file) =>
      file.type.startsWith("image/"),
    );
    if (inputRef.current) inputRef.current.value = "";
    if (!chosen.length) return;
    if (chosen.length > room) {
      toaster.create({
        description: `Up to ${MAX_INSPECTION_PHOTOS} photos. ${
          room > 0 ? `Only the first ${room} were added.` : "Remove one first."
        }`,
        type: "info",
      });
    }
    chosen.slice(0, Math.max(room, 0)).forEach((file) => void prepare(file));
  };

  const removeButton = (label: string, onClick: () => void) => (
    <IconButton
      aria-label={label}
      size="2xs"
      position="absolute"
      top="1.5"
      right="1.5"
      rounded="full"
      bg="blackAlpha.600"
      color="white"
      _hover={{ bg: "blackAlpha.800" }}
      onClick={onClick}
    >
      <XIcon boxSize="3" />
    </IconButton>
  );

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
            <CameraIcon boxSize="4.5" color="primary.300" />
          </Flex>
          <Box>
            <Text fontWeight="600" color="gray.500" fontSize=".875rem">
              Photos{" "}
              <Text as="span" color="gray.200" fontWeight="400">
                (Optional)
              </Text>
            </Text>
            <Text textStyle="xs" color="gray.200">
              Up to {MAX_INSPECTION_PHOTOS} photos of the vehicle. They&apos;re
              added to the PDF report.
            </Text>
          </Box>
        </HStack>
      </Card.Header>
      <Card.Body>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => onPick(event.target.files)}
        />
        <Grid
          templateColumns={{
            base: "repeat(3, 1fr)",
            sm: "repeat(4, 1fr)",
            md: "repeat(6, 1fr)",
          }}
          gap="3"
        >
          {photos.map((url, index) => (
            <Box key={url} {...tileProps}>
              <Image
                src={photoThumbnail(url, savedThumbnails[url])}
                alt={`Photo ${index + 1}`}
                w="full"
                h="full"
                objectFit="cover"
              />
              {removeButton(`Remove photo ${index + 1}`, () =>
                formik.setFieldValue(
                  "photos",
                  photos.filter((p) => p !== url),
                ),
              )}
            </Box>
          ))}

          {newPhotos.map((photo, index) => (
            <Box key={photo.id} {...tileProps}>
              <Image
                src={photo.preview}
                alt={`Photo ${photos.length + index + 1}`}
                w="full"
                h="full"
                objectFit="cover"
              />
              {removeButton(`Remove photo ${photos.length + index + 1}`, () =>
                removeNew(photo),
              )}
            </Box>
          ))}

          {preparing.map((id) => (
            <Flex key={id} {...tileProps} align="center" justify="center">
              <Spinner size="sm" color="primary.300" />
            </Flex>
          ))}

          {room > 0 && (
            <chakra.button
              type="button"
              {...tileProps}
              display="flex"
              flexDirection="column"
              alignItems="center"
              justifyContent="center"
              gap="1.5"
              bg="white"
              borderWidth="1px"
              borderStyle="dashed"
              borderColor="gray.100"
              color="gray.300"
              cursor="pointer"
              _hover={{ borderColor: "primary.300", color: "primary.300" }}
              _focusVisible={{
                outline: "2px solid",
                outlineColor: "primary.300",
                outlineOffset: "2px",
              }}
              onClick={() => inputRef.current?.click()}
            >
              <PlusIcon boxSize="3.5" />
              <Text fontSize="12px" fontWeight="500">
                Add photos
              </Text>
            </chakra.button>
          )}
        </Grid>
        {typeof formik.errors.photos === "string" && (
          <Text mt="2" fontSize=".625rem" color="error.300">
            {formik.errors.photos}
          </Text>
        )}
      </Card.Body>
    </Card.Root>
  );
}
