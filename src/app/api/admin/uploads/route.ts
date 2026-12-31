import { NextResponse } from "next/server";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";
import { detectImageMimeFromBytes, getStorageProvider } from "@/lib/storage";

export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

export async function POST(request: Request) {
  const auth = await requireAdminAuth(request);
  if (!auth.ok) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Please attach an image file." },
        { status: 400, headers: ADMIN_NO_STORE_HEADERS },
      );
    }

    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Image must be smaller than 2 MB." },
        { status: 400, headers: ADMIN_NO_STORE_HEADERS },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedMime = detectImageMimeFromBytes(buffer);
    if (!detectedMime) {
      return NextResponse.json(
        { ok: false, error: "Only valid JPG, PNG, or WebP images are allowed." },
        { status: 400, headers: ADMIN_NO_STORE_HEADERS },
      );
    }

    const stored = await getStorageProvider().save({
      buffer,
      contentType: detectedMime,
      folder: "cards",
    });

    return NextResponse.json(
      { ok: true, file: stored },
      { status: 201, headers: ADMIN_NO_STORE_HEADERS },
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Upload failed.",
      },
      { status: 400, headers: ADMIN_NO_STORE_HEADERS },
    );
  }
}
