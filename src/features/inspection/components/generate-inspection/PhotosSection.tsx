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
} from "@chakra-ui/react";
import { CameraIcon, PlusIcon, XIcon } from "@/assets/custom";
import { toaster } from "@/components/ui";
import { getErrorMessage } from "@/utils/handle-error";
import { photoThumbnail } from "@/utils/photo-url";
import { shrinkImage } from "@/utils/shrink-image";
import { uploadInspectionPhoto } from "../../api/service";
import { MAX_INSPECTION_PHOTOS } from "../../constants/limits";
import type { InspectionFormApi } from "./useInspectionForm";

/** What the API takes per file. */
const MAX_FILE_BYTES = 10 * 1024 * 1024;

interface Pending {
  id: number;
  preview: string;
}

const tileProps = {
  position: "relative",
  aspectRatio: "1",
  rounded: "lg",
  overflow: "hidden",
  bg: "gray.50",
} as const;

/**
 * General photos of the vehicle, several at a time. Each is made smaller on
 * the device, uploaded straight away, and saved with the inspection. They go
 * on the PDF report.
 */
export function PhotosSection({ form }: { form: InspectionFormApi }) {
  const { formik, setUploadingPhotos } = form;
  const photos = formik.values.photos;
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const nextId = useRef(0);
  // Thumbnails of the photos uploaded here; a photo loaded with the
  // inspection shows itself, which is fine for a handful.
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  // Uploads finish one by one, before the form re-renders: each adds to the
  // latest list, not the one this render saw.
  const photosRef = useRef(photos);
  photosRef.current = photos;
  const setPhotos = (next: string[]) => {
    photosRef.current = next;
    void formik.setFieldValue("photos", next);
  };

  // Previews are object URLs: free them if the form closes mid-upload.
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  useEffect(
    () => () =>
      pendingRef.current.forEach((p) => URL.revokeObjectURL(p.preview)),
    [],
  );

  const room = MAX_INSPECTION_PHOTOS - photos.length - pending.length;

  const upload = async (file: File) => {
    const id = nextId.current++;
    const preview = URL.createObjectURL(file);
    setPending((list) => [...list, { id, preview }]);
    setUploadingPhotos((count) => count + 1);
    try {
      const small = await shrinkImage(file);
      if (small.size > MAX_FILE_BYTES) {
        throw new Error(`${file.name} is over 10 MB`);
      }
      const { fileUrl, thumbnailUrl } = await uploadInspectionPhoto(
        small,
        formik.values.clientId,
      );
      if (thumbnailUrl) {
        setThumbs((t) => ({ ...t, [fileUrl]: thumbnailUrl }));
      }
      setPhotos([...photosRef.current, fileUrl]);
    } catch (error) {
      toaster.create({
        title: "A photo didn't upload",
        description: getErrorMessage(error) ?? "Please try again.",
        type: "error",
      });
    } finally {
      URL.revokeObjectURL(preview);
      setPending((list) => list.filter((p) => p.id !== id));
      setUploadingPhotos((count) => count - 1);
    }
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
    chosen.slice(0, Math.max(room, 0)).forEach((file) => void upload(file));
  };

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
                src={photoThumbnail(url, thumbs[url])}
                alt={`Photo ${index + 1}`}
                w="full"
                h="full"
                objectFit="cover"
              />
              <IconButton
                aria-label={`Remove photo ${index + 1}`}
                size="2xs"
                position="absolute"
                top="1.5"
                right="1.5"
                rounded="full"
                bg="blackAlpha.600"
                color="white"
                _hover={{ bg: "blackAlpha.800" }}
                onClick={() => setPhotos(photos.filter((p) => p !== url))}
              >
                <XIcon boxSize="3" />
              </IconButton>
            </Box>
          ))}

          {pending.map((item) => (
            <Box key={item.id} {...tileProps}>
              <Image
                src={item.preview}
                alt=""
                w="full"
                h="full"
                objectFit="cover"
                opacity={0.5}
              />
              <Flex
                position="absolute"
                inset="0"
                align="center"
                justify="center"
              >
                <Spinner size="sm" color="primary.300" />
              </Flex>
            </Box>
          ))}

          {room > 0 && (
            <Flex
              as="button"
              {...tileProps}
              direction="column"
              align="center"
              justify="center"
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
            </Flex>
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
