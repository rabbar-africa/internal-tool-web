/**
 * Most photos one inspection can hold. Must match MAX_INSPECTION_PHOTOS in
 * internal-tool-backend/src/inspections/constants/inspection-limits.ts.
 */
export const MAX_INSPECTION_PHOTOS = 12;

/** Highest odometer reading accepted, in km (API: same). */
export const MAX_MILEAGE = 9_999_999;

/** "85,000 km", or "" when there's no reading. */
export const formatMileage = (km?: number | null) =>
  km === null || km === undefined ? "" : `${km.toLocaleString("en-US")} km`;
