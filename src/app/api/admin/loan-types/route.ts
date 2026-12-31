import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { refreshPublicPages } from "@/lib/revalidate";
import { adminLoanTypeSchema, slugifyText } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminAuth(request, { requireCsrf: false });
  if (!auth.ok) return auth.response;

  const items = await prisma.loanType.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return NextResponse.json(
    { ok: true, items },
    { status: 200, headers: ADMIN_NO_STORE_HEADERS },
  );
}

export async function POST(request: Request) {
  const auth = await requireAdminAuth(request);
  if (!auth.ok) return auth.response;

  const rawBody = await request.json().catch(() => null);
  const parsed = adminLoanTypeSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Invalid loan type input." },
      { status: 422, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  const maxSort = await prisma.loanType.aggregate({ _max: { sortOrder: true } });
  const nextSortOrder = (maxSort._max.sortOrder ?? 0) + 1;
  const slug = parsed.data.slug || slugifyText(parsed.data.name) || `loan-${Date.now()}`;

  try {
    const created = await prisma.loanType.create({
      data: {
        name: parsed.data.name,
        slug,
        iconKey: parsed.data.iconKey,
        shortDescription: parsed.data.shortDescription,
        startingRate: parsed.data.startingRate ?? null,
        isActive: parsed.data.isActive ?? true,
        isSample: parsed.data.isSample ?? false,
        sortOrder: nextSortOrder,
      },
    });

    await refreshPublicPages();

    return NextResponse.json(
      { ok: true, item: created },
      { status: 201, headers: ADMIN_NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { ok: false, error: "A loan type with this slug already exists." },
        { status: 409, headers: ADMIN_NO_STORE_HEADERS },
      );
    }
    throw error;
  }
}
