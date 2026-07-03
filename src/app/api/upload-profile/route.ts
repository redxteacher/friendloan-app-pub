import { NextRequest, NextResponse } from "next/server";
import { uploadImage, deleteImage } from "@/lib/vercel-blob";

/**
 * POST — Upload a debtor profile image to Vercel Blob under profile/ folder.
 * Body: { image: "data:image/...;base64,..." }
 * Response: { url: "https://...blob.vercel-storage.com/profile/avatar-....jpg" }
 */
export async function POST(request: NextRequest) {
  try {
    const { image } = await request.json();
    if (!image) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    const url = await uploadImage(
      image,
      `profile/avatar-${Date.now()}.jpg`
    );

    return NextResponse.json({ url });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("upload-profile error:", msg.slice(0, 300));
    return NextResponse.json({ error: msg.slice(0, 500) }, { status: 500 });
  }
}

/**
 * DELETE — Remove a previously uploaded profile image from Vercel Blob.
 * Body: { url: "https://...blob.vercel-storage.com/profile/avatar-....jpg" }
 */
export async function DELETE(request: NextRequest) {
  try {
    const { url } = await request.json();
    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "Missing url" }, { status: 400 });
    }
    await deleteImage(url);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("delete-profile error:", msg.slice(0, 300));
    return NextResponse.json({ error: msg.slice(0, 500) }, { status: 500 });
  }
}