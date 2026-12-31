import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as loginPost } from "@/app/api/admin/auth/login/route";
import { GET as exportCsvGet } from "@/app/api/admin/leads/export/route";
import { POST as createLoanTypePost } from "@/app/api/admin/loan-types/route";
import { POST as uploadPost } from "@/app/api/admin/uploads/route";
import { GET as serveUploadGet } from "@/app/api/uploads/[...key]/route";
import * as authModule from "@/lib/auth";
import { prisma } from "@/lib/db";
import * as rateLimitModule from "@/lib/rate-limit";
import * as revalidateModule from "@/lib/revalidate";
import * as storageModule from "@/lib/storage";

const VALID_SESSION: authModule.AdminSession = {
  adminId: "11111111-1111-4111-8111-111111111111",
  email: "admin@newfrontlinebazaar.in",
  name: "Site Admin",
  csrfToken: "a".repeat(64),
  createdAt: "2026-12-28T12:00:00.000Z",
};

describe("Phase 5 Admin API security & functionality", () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    for (const dir of tempDirs.splice(0)) {
      await fs.rm(dir, { recursive: true, force: true });
    }
    vi.restoreAllMocks();
  });

  it("blocks unauthorized requests with 401", async () => {
    const req = new Request("https://newfrontlinebazaar.in/api/admin/loan-types", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://newfrontlinebazaar.in",
        Host: "newfrontlinebazaar.in",
      },
      body: JSON.stringify({ name: "Test" }),
    });

    const res = await createLoanTypePost(req);
    expect(res.status).toBe(401);
  });

  it("rejects mutating admin requests missing or invalid X-CSRF-Token (403)", async () => {
    const redisModule = await import("@/lib/redis");
    const mockRedis = {
      status: "ready",
      get: vi.fn().mockResolvedValueOnce(JSON.stringify(VALID_SESSION)),
    };
    vi.spyOn(redisModule, "getRedisClient").mockReturnValueOnce(mockRedis as never);

    const req = new Request("https://newfrontlinebazaar.in/api/admin/loan-types", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `${authModule.ADMIN_SESSION_COOKIE}=${"x".repeat(64)}`,
        Origin: "https://newfrontlinebazaar.in",
        Host: "newfrontlinebazaar.in",
        "X-CSRF-Token": "wrong-token",
      },
      body: JSON.stringify({
        name: "Personal Loan",
        iconKey: "wallet",
        shortDescription: "Valid description here",
      }),
    });

    const res = await createLoanTypePost(req);
    expect(res.status).toBe(403);
  });

  it("enforces login rate limit (429 + Retry-After) and generic 401 on invalid credentials", async () => {
    vi.spyOn(rateLimitModule, "checkRateLimit").mockResolvedValueOnce({
      allowed: false,
      remaining: 0,
      retryAfterSec: 900,
    });

    const limitedRes = await loginPost(
      new Request("https://newfrontlinebazaar.in/api/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://newfrontlinebazaar.in",
          Host: "newfrontlinebazaar.in",
        },
        body: JSON.stringify({ email: "admin@newfrontlinebazaar.in", password: "wrong" }),
      }),
    );
    expect(limitedRes.status).toBe(429);
    expect(limitedRes.headers.get("Retry-After")).toBe("900");

    vi.spyOn(rateLimitModule, "checkRateLimit").mockResolvedValueOnce({
      allowed: true,
      remaining: 4,
      retryAfterSec: 0,
    });
    vi.spyOn(prisma.adminUser, "findUnique").mockResolvedValueOnce(null);

    const badCredRes = await loginPost(
      new Request("https://newfrontlinebazaar.in/api/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://newfrontlinebazaar.in",
          Host: "newfrontlinebazaar.in",
        },
        body: JSON.stringify({ email: "nobody@example.com", password: "wrong" }),
      }),
    );
    expect(badCredRes.status).toBe(401);
    const body = await badCredRes.json();
    expect(body.error).toBe("Invalid email or password.");
  });

  it("creates a loan type and refreshes public pages", async () => {
    vi.spyOn(authModule, "requireAdminAuth").mockResolvedValueOnce({
      ok: true,
      session: VALID_SESSION,
      token: "t".repeat(64),
    });
    vi.spyOn(prisma.loanType, "aggregate").mockResolvedValueOnce({
      _max: { sortOrder: 2 },
    } as never);
    vi.spyOn(prisma.loanType, "create").mockResolvedValueOnce({
      id: "22222222-2222-4222-8222-222222222222",
      slug: "personal-loan",
      name: "Personal Loan",
      iconKey: "wallet",
      shortDescription: "Simple personal loan inquiry",
      startingRate: null,
      isSample: false,
      isActive: true,
      sortOrder: 3,
    } as never);
    const refreshSpy = vi
      .spyOn(revalidateModule, "refreshPublicPages")
      .mockResolvedValueOnce();

    const res = await createLoanTypePost(
      new Request("https://newfrontlinebazaar.in/api/admin/loan-types", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": VALID_SESSION.csrfToken,
        },
        body: JSON.stringify({
          name: "Personal Loan",
          iconKey: "wallet",
          shortDescription: "Simple personal loan inquiry",
        }),
      }),
    );

    expect(res.status).toBe(201);
    expect(refreshSpy).toHaveBeenCalledOnce();
  });

  it("rejects spoofed image uploads and serves valid uploaded PNG files", async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "nfb-admin-upload-"));
    tempDirs.push(tempDir);
    const storage = new storageModule.LocalVolumeStorageProvider(tempDir);
    vi.spyOn(storageModule, "getStorageProvider").mockReturnValue(storage);

    vi.spyOn(authModule, "requireAdminAuth").mockResolvedValue({
      ok: true,
      session: VALID_SESSION,
      token: "t".repeat(64),
    });

    // Spoofed file claiming to be image/png but containing text
    const badForm = new FormData();
    badForm.append(
      "file",
      new File([Buffer.from("not a real png image")], "fake.png", { type: "image/png" }),
    );
    const badRes = await uploadPost(
      new Request("https://newfrontlinebazaar.in/api/admin/uploads", {
        method: "POST",
        body: badForm,
      }),
    );
    expect(badRes.status).toBe(400);

    // Genuine PNG header bytes
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const okForm = new FormData();
    okForm.append("file", new File([validPng], "card.png", { type: "image/png" }));

    const okRes = await uploadPost(
      new Request("https://newfrontlinebazaar.in/api/admin/uploads", {
        method: "POST",
        body: okForm,
      }),
    );
    expect(okRes.status).toBe(201);
    const uploaded = (await okRes.json()) as { file: { key: string; url: string } };
    expect(uploaded.file.url).toMatch(/^\/api\/uploads\/cards\//);

    // Verify GET /api/uploads/[...key] serves the file back
    const serveRes = await serveUploadGet(
      new Request(`https://newfrontlinebazaar.in${uploaded.file.url}`),
      { params: Promise.resolve({ key: uploaded.file.key.split("/") }) },
    );
    expect(serveRes.status).toBe(200);
    expect(serveRes.headers.get("Content-Type")).toBe("image/png");
    expect(serveRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("exports CSV protected against formula injection", async () => {
    vi.spyOn(authModule, "requireAdminAuth").mockResolvedValueOnce({
      ok: true,
      session: VALID_SESSION,
      token: "t".repeat(64),
    });
    vi.spyOn(prisma.lead, "findMany").mockResolvedValueOnce([
      {
        id: "lead-1",
        referenceNumber: "NFB-20261228-CSV001",
        leadType: "LOAN",
        status: "NEW",
        fullName: "=HYPERLINK(\"http://evil\",\"Click\")",
        mobile: "9000000000",
        email: null,
        city: "+Mumbai",
        pinCode: "400001",
        loanTypeNameSnapshot: "Personal Loan",
        loanAmount: 500000,
        creditCardNameSnapshot: null,
        calculatorType: null,
        calculatorData: null,
        employmentType: "SALARIED",
        monthlyIncome: 50000,
        crmSyncStatus: "SKIPPED",
        consentAt: new Date("2026-12-28T12:00:00.000Z"),
        createdAt: new Date("2026-12-28T12:00:00.000Z"),
        notes: "@SUM(1+1)",
      },
    ] as never);

    const res = await exportCsvGet(
      new Request("https://newfrontlinebazaar.in/api/admin/leads/export"),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    const csv = await res.text();
    expect(csv).toContain("\"'=HYPERLINK");
    expect(csv).toContain("'+Mumbai");
    expect(csv).toContain("'@SUM(1+1)");
  });
});
