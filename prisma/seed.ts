import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const isProduction = process.env.NODE_ENV === "production";
// Sample loan and credit card data is ALWAYS hidden in production until replaced and activated in /admin.
const sampleActiveByDefault = !isProduction;

const SAMPLE_LOAN_TYPES = [
  {
    slug: "personal-loan",
    name: "Personal Loan",
    iconKey: "wallet",
    shortDescription: "[Sample] Flexible personal loan options — update this description in Admin.",
    startingRate: null,
    sortOrder: 1,
  },
  {
    slug: "home-loan",
    name: "Home Loan",
    iconKey: "home",
    shortDescription: "[Sample] Home purchase and balance transfer options — update in Admin.",
    startingRate: null,
    sortOrder: 2,
  },
  {
    slug: "business-loan",
    name: "Business Loan",
    iconKey: "briefcase",
    shortDescription: "[Sample] Working capital and expansion finance — update in Admin.",
    startingRate: null,
    sortOrder: 3,
  },
  {
    slug: "car-loan",
    name: "Car Loan",
    iconKey: "car",
    shortDescription: "[Sample] New and pre-owned car financing options — update in Admin.",
    startingRate: null,
    sortOrder: 4,
  },
  {
    slug: "two-wheeler-loan",
    name: "Two Wheeler Loan",
    iconKey: "bike",
    shortDescription: "[Sample] Two-wheeler financing options — update in Admin.",
    startingRate: null,
    sortOrder: 5,
  },
  {
    slug: "loan-against-property",
    name: "Loan Against Property",
    iconKey: "building",
    shortDescription: "[Sample] Secured loan against residential or commercial property — update in Admin.",
    startingRate: null,
    sortOrder: 6,
  },
  {
    slug: "gold-loan",
    name: "Gold Loan",
    iconKey: "coins",
    shortDescription: "[Sample] Quick loan against gold ornaments — update in Admin.",
    startingRate: null,
    sortOrder: 7,
  },
  {
    slug: "education-loan",
    name: "Education Loan",
    iconKey: "graduation-cap",
    shortDescription: "[Sample] Domestic and overseas study finance options — update in Admin.",
    startingRate: null,
    sortOrder: 8,
  },
] as const;

const SAMPLE_CREDIT_CARDS = [
  {
    slug: "sample-rewards-card-a",
    cardName: "[Sample] Rewards Card A",
    bankName: "Sample Partner Bank A",
    joiningFee: "Sample fee (edit in Admin)",
    annualFee: "Sample fee (edit in Admin)",
    benefit1: "[Sample] Replace with partner card benefit 1 in Admin",
    benefit2: "[Sample] Replace with partner card benefit 2 in Admin",
    benefit3: "[Sample] Replace with partner card benefit 3 in Admin",
    sortOrder: 1,
  },
  {
    slug: "sample-travel-card-b",
    cardName: "[Sample] Everyday Card B",
    bankName: "Sample Partner Bank B",
    joiningFee: "Sample fee (edit in Admin)",
    annualFee: "Sample fee (edit in Admin)",
    benefit1: "[Sample] Replace with partner card benefit 1 in Admin",
    benefit2: "[Sample] Replace with partner card benefit 2 in Admin",
    benefit3: "[Sample] Replace with partner card benefit 3 in Admin",
    sortOrder: 2,
  },
] as const;

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "";
  const adminName = (process.env.ADMIN_NAME || "Site Administrator").trim();

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD must be set in environment before running seed (no default password is permitted).",
    );
  }
  if (adminPassword.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters long.");
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash,
      isActive: true,
    },
  });

  await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      contactPhone: "[Sample Phone - Edit in Admin]",
      contactEmail: "contact@newfrontlinebazaar.in",
      contactAddress: "[Sample Office Address - Edit in Admin]",
      foirPercent: 50,
      defaultEmiRate: 10,
      defaultEligibilityRate: 10,
      footerDisclaimer:
        "New Frontline Bazaar is an independent financial lead-generation platform and is not a bank or lender. All loan and credit card approvals, interest rates, fees, and final terms are decided solely by the respective lending partner.",
    },
  });

  for (const loan of SAMPLE_LOAN_TYPES) {
    await prisma.loanType.upsert({
      where: { slug: loan.slug },
      update: {},
      create: {
        slug: loan.slug,
        name: loan.name,
        iconKey: loan.iconKey,
        shortDescription: loan.shortDescription,
        startingRate: loan.startingRate,
        isSample: true,
        isActive: sampleActiveByDefault,
        sortOrder: loan.sortOrder,
      },
    });
  }

  for (const card of SAMPLE_CREDIT_CARDS) {
    await prisma.creditCard.upsert({
      where: { slug: card.slug },
      update: {},
      create: {
        slug: card.slug,
        cardName: card.cardName,
        bankName: card.bankName,
        joiningFee: card.joiningFee,
        annualFee: card.annualFee,
        benefit1: card.benefit1,
        benefit2: card.benefit2,
        benefit3: card.benefit3,
        imageUrl: null,
        imageKey: null,
        isSample: true,
        isActive: sampleActiveByDefault,
        sortOrder: card.sortOrder,
      },
    });
  }

  console.log(
    JSON.stringify({
      event: "seed_complete",
      environment: process.env.NODE_ENV || "development",
      sampleItemsActive: sampleActiveByDefault,
      loanTypesSeeded: SAMPLE_LOAN_TYPES.length,
      creditCardsSeeded: SAMPLE_CREDIT_CARDS.length,
    }),
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
