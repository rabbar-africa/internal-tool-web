/**
 * A resized copy of an image stored on Cloudinary, made on their side from the
 * address. Other addresses come back unchanged.
 *
 *   cloudinaryImage(url, "f_jpg,q_auto,w_1200")
 */
export function cloudinaryImage(url: string, transform: string): string {
  const marker = "/image/upload/";
  if (!url.includes("res.cloudinary.com") || !url.includes(marker)) return url;
  return url.replace(marker, `${marker}${transform}/`);
}

/** A small square preview for lists of photos. */
export const photoThumbnail = (url: string) =>
  cloudinaryImage(url, "c_fill,w_320,h_320,f_auto,q_auto");

/**
 * For a PDF: the PDF library only draws JPG and PNG, and phones often take
 * HEIC or WebP. Also keeps the file small.
 */
export const photoForPdf = (url: string) =>
  cloudinaryImage(url, "c_limit,w_1200,f_jpg,q_auto");
