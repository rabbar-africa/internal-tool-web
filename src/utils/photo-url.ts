/**
 * Photo addresses for display. Files are stored in S3, where every photo is
 * saved as a JPEG no larger than 1600 px with a 320×320 thumbnail beside it;
 * the API sends the thumbnail's address (`thumbnailUrl` on upload,
 * `photoThumbnails` on an inspection), already carrying its pass.
 *
 * Photos stored on Cloudinary before the move are still resized there from
 * the address, until the copy to S3 is done. Any other address comes back
 * unchanged.
 */
function cloudinaryImage(url: string, transform: string): string {
  const marker = "/image/upload/";
  if (!url.includes("res.cloudinary.com") || !url.includes(marker)) return url;
  return url.replace(marker, `${marker}${transform}/`);
}

/** A small square preview for lists of photos: the stored thumbnail if there is one. */
export const photoThumbnail = (url: string, thumbnail?: string | null) =>
  thumbnail || cloudinaryImage(url, "c_fill,w_320,h_320,f_auto,q_auto");

/**
 * For a PDF: the PDF library only draws JPG and PNG. Photos in S3 already
 * are JPEG and small; one still on Cloudinary is converted there.
 */
export const photoForPdf = (url: string) =>
  cloudinaryImage(url, "c_limit,w_1200,f_jpg,q_auto");
