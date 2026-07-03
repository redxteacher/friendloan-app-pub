import { put } from "@vercel/blob";
import { del } from "@vercel/blob";

const MAX_BYTES = 4.5 * 1024 * 1024; // Vercel Blob free-tier limit: ~4.5 MB

/**
 * Upload a base64-encoded image to Vercel Blob and return its public URL.
 *
 * @param base64Data - Raw base64 string, optionally with a data-URL prefix (e.g., `data:image/png;base64,...`).
 * @param fileName   - File name for Blob storage. Non-alphanumeric characters are sanitised.
 * @returns The public URL of the uploaded blob.
 */
export async function uploadImage(
  base64Data: string,
  fileName: string
): Promise<string> {
  const mime =
    base64Data.match(/^data:([^;]+);/)?.[1] || "image/jpeg";

  const rawBase64 = base64Data.split(",")[1] || base64Data;
  const buffer = Buffer.from(rawBase64, "base64");

  if (buffer.byteLength > MAX_BYTES) {
    throw new Error(
      `Image too large: ${(buffer.byteLength / 1024 / 1024).toFixed(1)} MB (max 4.5 MB)`
    );
  }

  const safeName = fileName.replace(/[^a-zA-Z0-9._/-]/g, "_");

  const { url } = await put(safeName, buffer, {
    access: "public",
    contentType: mime,
    addRandomSuffix: true,
  });

  return url;
}

/**
 * Delete a previously uploaded blob by its public URL.
 *
 * This function is called by `DELETE /api/payments/[id]` to clean up the slip image
 * when a payment record is deleted. If you need to wire it into other deletion flows
 * (e.g., receipt deletion), import and call it from the relevant route handler.
 */
export async function deleteImage(url: string): Promise<void> {
  await del(url);
}
