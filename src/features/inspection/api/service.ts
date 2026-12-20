import { axios } from "@/lib/axios";
import type { InspectionPayload } from "../components/generate-inspection/inspection-form.types";
import type {
  DraftAdvisoryPayload,
  InspectionFilter,
  SummarizeNotesPayload,
} from "@/shared/interface/inspection";
import { buildUrlWithQueryParams } from "@/utils/build-url-query";

/** New photos and how far their upload has got (0–100). */
export interface InspectionPhotoUpload {
  files: File[];
  onProgress?: (percent: number) => void;
}

/**
 * The inspection and its new photos as one multipart form: the record as JSON
 * in `data`, the files in `photos`. The API stores the photos and saves the
 * inspection together — if one photo is refused, nothing is kept.
 */
const sendWithPhotos = async (
  method: "post" | "put",
  url: string,
  data: object,
  { files, onProgress }: InspectionPhotoUpload,
) => {
  const form = new FormData();
  form.append("data", JSON.stringify(data));
  files.forEach((file) => form.append("photos", file, file.name));
  const res = await axios.request({
    method,
    url,
    data: form,
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    },
  });
  return res.data;
};

/**
 * Create an inspection record, with any new photos in the same request. The
 * PDF is generated on the frontend (see useInspectionPdf), so this returns
 * the saved inspection — the caller redirects to its detail page.
 */
export const createInspection = async (
  data: InspectionPayload,
  photos?: InspectionPhotoUpload,
) => {
  if (photos?.files.length) {
    return sendWithPhotos("post", "/inspections/with-photos", data, photos);
  }
  const res = await axios.post("/inspections", data);
  return res.data;
};

export const getInspections = async (filters: InspectionFilter = {}) => {
  const baseUrl = "/inspections";
  const apiUrl = buildUrlWithQueryParams(baseUrl, filters);

  const res = await axios.get(apiUrl);
  return res.data;
};

/**
 * Save changes to an inspection. `data.photos` is the saved photos to keep, in
 * order; new photos are sent with it and added after them.
 */
export const updateInspection = async (
  id: string,
  data: Partial<InspectionPayload>,
  photos?: InspectionPhotoUpload,
) => {
  if (photos?.files.length) {
    return sendWithPhotos(
      "put",
      `/inspections/${id}/with-photos`,
      data,
      photos,
    );
  }
  const res = await axios.put(`/inspections/${id}`, data);
  return res.data;
};

export const getInspectionById = async (id: string) => {
  const res = await axios.get(`/inspections/${id}`);
  return res.data;
};

export const deleteInspection = async (id: string) => {
  const res = await axios.delete(`/inspections/${id}`);
  return res.data;
};

/**
 * Ask the AI to draft an advisory from the findings. Stateless — nothing is
 * saved. The technician reviews and edits the draft, and it is persisted only
 * when the inspection itself is saved.
 */
export const draftInspectionAdvisory = async (data: DraftAdvisoryPayload) => {
  const res = await axios.post("/inspections/ai/advisory", data);
  return res.data;
};

/**
 * Draft the free-text notes summary as HTML. Superseded by the advisory for the
 * checklist report, but the classic PDF still renders `generalNotes`, so this
 * stays available. Stateless — the result lands in the editor for review.
 */
export const summarizeInspectionNotes = async (data: SummarizeNotesPayload) => {
  const res = await axios.post("/inspections/ai/summarize-notes", data);
  return res.data;
};

/** Marks an inspection COMPLETED. Rejected while required checks are unanswered. */
export const completeInspection = async (id: string) => {
  const res = await axios.patch(`/inspections/${id}/complete`);
  return res.data;
};

export const addInspectionPhotos = async (id: string, photos: string[]) => {
  const res = await axios.patch(`/inspections/${id}/photos`, { photos });
  return res.data;
};

export const getVehicleInspectionHistory = async (vehicleId: string) => {
  const res = await axios.get(`/inspections/vehicle/${vehicleId}/history`);
  return res.data;
};
