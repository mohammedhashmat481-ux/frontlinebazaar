import { NextResponse } from "next/server";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { refreshPublicPages } from "@/lib/revalidate";
import { adminReorderSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const auth = await requireAdminAuth(request);
  if (!auth.ok) return auth.response;

  const rawBody = await request.json().catch(() => null);
  const parsed = adminReorderSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid reorder list." },
      { status: 422, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  await prisma.$transaction(
    parsed.data.orderedIds.map((id, index) =>
      prisma.creditCard.update({
        where: { id },
        data: { sortOrder: index + 1 },
      }),
    ),
  );

  await refreshPublicPages();

  return NextResponse.json({ ok: true }, { status: 200, headers: ADMIN_NO_STORE_HEADERS });
}
