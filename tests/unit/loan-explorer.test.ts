import { describe, expect, it } from "vitest";
import {
  DEV_PREVIEW_LOAN_TYPES,
  filterCategoryGroups,
  LOAN_EXPLORER_CATEGORIES,
  matchLoanTypeId,
} from "@/lib/loan-explorer";

describe("Loan Explorer filter catalog", () => {
  it("contains all 4 main categories with overview, amount, type, and need filters", () => {
    const ids = LOAN_EXPLORER_CATEGORIES.map((c) => c.id);
    expect(ids).toEqual(["personal", "business", "home", "other"]);

    for (const cat of LOAN_EXPLORER_CATEGORIES) {
      expect(cat.groups.overview.length).toBeGreaterThan(0);
      expect(cat.groups.amount.length).toBeGreaterThan(0);
      expect(cat.groups.type.length).toBeGreaterThan(0);
      expect(cat.groups.need.length).toBeGreaterThan(0);
    }
  });

  it("matches loan categories to active LoanTypes by slug or name keywords", () => {
    expect(matchLoanTypeId(DEV_PREVIEW_LOAN_TYPES, ["personal"])).toBe("dev-personal");
    expect(matchLoanTypeId(DEV_PREVIEW_LOAN_TYPES, ["business"])).toBe("dev-business");
    expect(matchLoanTypeId(DEV_PREVIEW_LOAN_TYPES, ["home"])).toBe("dev-home");
    expect(matchLoanTypeId(DEV_PREVIEW_LOAN_TYPES, ["property", "lap"])).toBe("dev-lap");
    expect(matchLoanTypeId(DEV_PREVIEW_LOAN_TYPES, ["nonexistent"])).toBe("");
  });

  it("filters option groups accurately by search keyword", () => {
    const personal = LOAN_EXPLORER_CATEGORIES[0];
    const filtered = filterCategoryGroups(personal, "medical");
    expect(filtered.need.map((o) => o.id)).toEqual(["pl-medical"]);
    expect(filtered.overview).toHaveLength(0);
    expect(filtered.amount).toHaveLength(0);
    expect(filtered.type).toHaveLength(0);
  });

  it("keeps DEV_PREVIEW_LOAN_TYPES free of invented rates", () => {
    expect(DEV_PREVIEW_LOAN_TYPES).toHaveLength(8);
    for (const lt of DEV_PREVIEW_LOAN_TYPES) {
      expect(lt.startingRate).toBeNull();
    }
  });
});
