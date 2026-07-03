import { NextRequest, NextResponse } from "next/server";
import { uploadImage, deleteImage } from "@/lib/vercel-blob";

export async function POST(request: NextRequest) {
  try {
    const { image, fileName } = await request.json();
    if (!image) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    const url = await uploadImage(
      image,
      fileName || `slip-${Date.now()}.jpg`
    );

    return NextResponse.json({ url });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("upload-slip error:", msg.slice(0, 300));
    return NextResponse.json({ error: msg.slice(0, 500) }, { status: 500 });
  }
}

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
    console.error("delete-blob error:", msg.slice(0, 300));
    return NextResponse.json({ error: msg.slice(0, 500) }, { status: 500 });
  }
}
