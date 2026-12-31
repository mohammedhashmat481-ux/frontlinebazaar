import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { adminChangePasswordSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireAdminAuth(request);
  if (!auth.ok) return auth.response;

  const rawBody = await request.json().catch(() => null);
  const parsed = adminChangePasswordSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message || "Invalid password input.",
      },
      { status: 422, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  const admin = await prisma.adminUser.findUnique({
    where: { id: auth.session.adminId },
  });
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Admin account not found." },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  const matches = await bcrypt.compare(parsed.data.currentPassword, admin.passwordHash);
  if (!matches) {
    return NextResponse.json(
      { ok: false, error: "Current password is incorrect." },
      { status: 400, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  const nextHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { passwordHash: nextHash },
  });

  return NextResponse.json(
    { ok: true, message: "Password updated successfully." },
    { status: 200, headers: ADMIN_NO_STORE_HEADERS },
  );
}
