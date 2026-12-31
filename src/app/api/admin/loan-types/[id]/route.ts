import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { refreshPublicPages } from "@/lib/revalidate";
import { adminLoanTypeSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const existing = await prisma.loanType.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "Loan type not found." },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = adminLoanTypeSchema.partial().safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Invalid loan type update." },
      { status: 422, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  try {
    const updated = await prisma.loanType.update({
      where: { id },
      data: parsed.data,
    });

    await refreshPublicPages();

    return NextResponse.json(
      { ok: true, item: updated },
      { status: 200, headers: ADMIN_NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { ok: false, error: "Slug is already in use." },
        { status: 409, headers: ADMIN_NO_STORE_HEADERS },
      );
    }
    throw error;
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const existing = await prisma.loanType.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "Loan type not found." },
      { status: 404, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  await prisma.loanType.delete({ where: { id } });
  await refreshPublicPages();

  return NextResponse.json({ ok: true }, { status: 200, headers: ADMIN_NO_STORE_HEADERS });
}
