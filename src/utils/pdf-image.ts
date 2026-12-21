/**
 * An image for a PDF built in the browser, as `<Image src={pdfImage(url)} />`.
 *
 * Pass every remote image through this rather than its bare address. S3 only
 * says a site may read a file when the request names the site, and an ordinary
 * `<img>` doesn't. So once a page has shown a logo or photo, the browser holds
 * a copy without that permission, and the PDF library's own request is given
 * that copy and blocked: the image is silently missing from the PDF. When the
 * first try is blocked, this one asks S3 again, past the browser's copy.
 */
export const pdfImage = (url: string) => async (): Promise<Blob> => {
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    response = await fetch(url, { cache: "reload" });
  }
  if (!response.ok) {
    throw new Error(`Image for the PDF answered ${response.status}`);
  }
  return response.blob();
};
