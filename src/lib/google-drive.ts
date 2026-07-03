// DEPRECATED: Google Drive upload no longer works with standalone service accounts.
// Use vercel-blob.ts instead.
// Moved to Vercel Blob. Keep this export for backward compatibility.
export { uploadImage as uploadSlip, uploadImage, deleteImage } from "./vercel-blob";
