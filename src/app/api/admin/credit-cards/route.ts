import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ADMIN_NO_STORE_HEADERS, requireAdminAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { refreshPublicPages } from "@/lib/revalidate";
import { adminCreditCardSchema, slugifyText } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminAuth(request, { requireCsrf: false });
  if (!auth.ok) return auth.response;

  const items = await prisma.creditCard.findMany({
    orderBy: [{ sortOrder: "asc" }, { cardName: "asc" }],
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
  const parsed = adminCreditCardSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Invalid credit card input." },
      { status: 422, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  const maxSort = await prisma.creditCard.aggregate({ _max: { sortOrder: true } });
  const nextSortOrder = (maxSort._max.sortOrder ?? 0) + 1;
  const slug =
    parsed.data.slug ||
    slugifyText(`${parsed.data.bankName}-${parsed.data.cardName}`) ||
    `card-${Date.now()}`;

  try {
    const created = await prisma.creditCard.create({
      data: {
        cardName: parsed.data.cardName,
        slug,
        bankName: parsed.data.bankName,
        joiningFee: parsed.data.joiningFee,
        annualFee: parsed.data.annualFee,
        benefit1: parsed.data.benefit1,
        benefit2: parsed.data.benefit2,
        benefit3: parsed.data.benefit3,
        imageUrl: parsed.data.imageUrl ?? null,
        imageKey: parsed.data.imageKey ?? null,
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
        { ok: false, error: "A credit card with this slug already exists." },
        { status: 409, headers: ADMIN_NO_STORE_HEADERS },
      );
    }
    throw error;
  }
}
