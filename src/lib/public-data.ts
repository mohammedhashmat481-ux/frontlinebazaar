import { prisma } from "./db";
import { logger } from "./logger";
import { getOptionalReadyRedis } from "./redis";

export interface PublicSiteSettings {
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  foirPercent: number;
  defaultEmiRate: number;
  defaultEligibilityRate: number;
  footerDisclaimer: string;
}

export interface PublicLoanType {
  id: string;
  slug: string;
  name: string;
  iconKey: string;
  shortDescription: string;
  startingRate: string | null;
  sortOrder: number;
}

export interface PublicCreditCard {
  id: string;
  slug: string;
  cardName: string;
  bankName: string;
  joiningFee: string;
  annualFee: string;
  benefit1: string;
  benefit2: string;
  benefit3: string;
  imageUrl: string | null;
  sortOrder: number;
}

export const DEFAULT_SITE_SETTINGS: PublicSiteSettings = {
  contactPhone: "",
  contactEmail: "",
  contactAddress: "",
  foirPercent: 50,
  defaultEmiRate: 10,
  defaultEligibilityRate: 10,
  footerDisclaimer:
    "New Frontline Bazaar is an independent financial lead-generation platform and is not a bank or lender. All loan and credit card approvals, interest rates, fees, and final terms are decided solely by the respective lending partner.",
};

const CACHE_TTL_SECONDS = 300;

export const PUBLIC_CACHE_KEYS = {
  settings: "nfb:public:settings:v1",
  loanTypes: "nfb:public:loan-types:v1",
  creditCards: "nfb:public:credit-cards:v1",
} as const;

async function readCache<T>(key: string): Promise<T | null> {
  try {
    const redis = await getOptionalReadyRedis();
    if (!redis) return null;
    const raw = await Promise.race([
      redis.get(key),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 300)),
    ]);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function writeCache(key: string, value: unknown): Promise<void> {
  try {
    const redis = await getOptionalReadyRedis();
    if (!redis) return;
    await redis.set(key, JSON.stringify(value), "EX", CACHE_TTL_SECONDS);
  } catch {
    // Graceful degradation when Redis is unavailable
  }
}

export async function invalidatePublicCache(): Promise<void> {
  try {
    const redis = await getOptionalReadyRedis();
    if (redis) {
      await redis.del(
        PUBLIC_CACHE_KEYS.settings,
        PUBLIC_CACHE_KEYS.loanTypes,
        PUBLIC_CACHE_KEYS.creditCards,
      );
    }
  } catch (error) {
    logger.warn("public_cache_invalidate_failed", {
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

export async function getPublicSiteSettings(): Promise<PublicSiteSettings> {
  const cached = await readCache<PublicSiteSettings>(PUBLIC_CACHE_KEYS.settings);
  if (cached) return cached;

  if (!process.env.DATABASE_URL) {
    return DEFAULT_SITE_SETTINGS;
  }

  try {
    const row = await prisma.siteSetting.findUnique({ where: { id: 1 } });
    if (!row) {
      return DEFAULT_SITE_SETTINGS;
    }
    const settings: PublicSiteSettings = {
      contactPhone: row.contactPhone.trim(),
      contactEmail: row.contactEmail.trim(),
      contactAddress: row.contactAddress.trim(),
      foirPercent: Number(row.foirPercent),
      defaultEmiRate: Number(row.defaultEmiRate),
      defaultEligibilityRate: Number(row.defaultEligibilityRate),
      footerDisclaimer: row.footerDisclaimer.trim() || DEFAULT_SITE_SETTINGS.footerDisclaimer,
    };
    await writeCache(PUBLIC_CACHE_KEYS.settings, settings);
    return settings;
  } catch (error) {
    logger.warn("public_settings_db_fallback", {
      message: error instanceof Error ? error.message : String(error),
    });
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function getPublicLoanTypes(): Promise<PublicLoanType[]> {
  const cached = await readCache<PublicLoanType[]>(PUBLIC_CACHE_KEYS.loanTypes);
  if (cached) return cached;

  if (!process.env.DATABASE_URL) {
    return [];
  }

  try {
    const rows = await prisma.loanType.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        iconKey: true,
        shortDescription: true,
        startingRate: true,
        sortOrder: true,
      },
    });
    await writeCache(PUBLIC_CACHE_KEYS.loanTypes, rows);
    return rows;
  } catch (error) {
    logger.warn("public_loan_types_db_fallback", {
      message: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}

export async function getPublicCreditCards(): Promise<PublicCreditCard[]> {
  const cached = await readCache<PublicCreditCard[]>(PUBLIC_CACHE_KEYS.creditCards);
  if (cached) return cached;

  if (!process.env.DATABASE_URL) {
    return [];
  }

  try {
    const rows = await prisma.creditCard.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { cardName: "asc" }],
      select: {
        id: true,
        slug: true,
        cardName: true,
        bankName: true,
        joiningFee: true,
        annualFee: true,
        benefit1: true,
        benefit2: true,
        benefit3: true,
        imageUrl: true,
        sortOrder: true,
      },
    });
    await writeCache(PUBLIC_CACHE_KEYS.creditCards, rows);
    return rows;
  } catch (error) {
    logger.warn("public_credit_cards_db_fallback", {
      message: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}
