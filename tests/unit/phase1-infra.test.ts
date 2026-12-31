import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { redactPii } from "@/lib/logger";
import { LocalVolumeStorageProvider } from "@/lib/storage";

describe("Phase 1 infrastructure", () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    for (const dir of tempDirs.splice(0)) {
      await fs.rm(dir, { recursive: true, force: true });
    }
    vi.restoreAllMocks();
  });

  describe("PII-redacting logger", () => {
    it("redacts sensitive keys and inline Indian mobiles / emails", () => {
      const sanitized = redactPii({
        fullName: "Test Applicant",
        mobile: "9876543210",
        email: "person@example.com",
        pinCode: "400001",
        password: "secret",
        note: "Contact 9123456789 or user@domain.in for follow up",
        referenceNumber: "NFB-20261228-ABC123",
      }) as Record<string, unknown>;

      expect(sanitized.fullName).toBe("[REDACTED]");
      expect(sanitized.mobile).toBe("[REDACTED]");
      expect(sanitized.email).toBe("[REDACTED]");
      expect(sanitized.pinCode).toBe("[REDACTED]");
      expect(sanitized.password).toBe("[REDACTED]");
      expect(sanitized.note).toBe("Contact [REDACTED_MOBILE] or [REDACTED_EMAIL] for follow up");
      expect(sanitized.referenceNumber).toBe("NFB-20261228-ABC123");
    });
  });

  describe("LocalVolumeStorageProvider", () => {
    it("saves, reads, and deletes valid card images inside the configured volume directory", async () => {
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "nfb-uploads-"));
      tempDirs.push(tempDir);

      const storage = new LocalVolumeStorageProvider(tempDir);
      const samplePng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

      const stored = await storage.save({
        buffer: samplePng,
        contentType: "image/png",
        folder: "cards",
      });

      expect(stored.key).toMatch(/^cards\/\d+-[a-f0-9]{16}\.png$/);
      expect(stored.url).toBe(`/api/uploads/${stored.key}`);
      expect(stored.sizeBytes).toBe(samplePng.byteLength);

      const loaded = await storage.read(stored.key);
      expect(loaded).not.toBeNull();
      expect(loaded?.contentType).toBe("image/png");
      expect(loaded?.buffer.equals(samplePng)).toBe(true);

      await storage.delete(stored.key);
      const afterDelete = await storage.read(stored.key);
      expect(afterDelete).toBeNull();
    });

    it("rejects unsupported MIME types and path traversal keys", async () => {
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "nfb-uploads-"));
      tempDirs.push(tempDir);

      const storage = new LocalVolumeStorageProvider(tempDir);

      await expect(
        storage.save({
          buffer: Buffer.from("<svg></svg>"),
          contentType: "image/svg+xml",
        }),
      ).rejects.toThrow(/Unsupported image type/);

      await expect(storage.read("../../etc/passwd")).rejects.toThrow(/Invalid storage key/);
      await expect(storage.delete("..\\secret.env")).rejects.toThrow(/Invalid storage key/);
    });
  });

  describe("GET /api/health", () => {
    it("returns 200 when database and redis are up, and 503 when either is down", async () => {
      const dbModule = await import("@/lib/db");
      const redisModule = await import("@/lib/redis");
      const { GET } = await import("@/app/api/health/route");

      vi.spyOn(dbModule, "checkDatabaseHealth").mockResolvedValueOnce({ ok: true, latencyMs: 4 });
      vi.spyOn(redisModule, "checkRedisHealth").mockResolvedValueOnce({ ok: true, latencyMs: 2 });

      const okRes = await GET();
      expect(okRes.status).toBe(200);
      expect(okRes.headers.get("Cache-Control")).toBe("no-store, private");
      const okBody = await okRes.json();
      expect(okBody.status).toBe("ok");
      expect(okBody.services.database.status).toBe("up");
      expect(okBody.services.redis.status).toBe("up");

      vi.spyOn(dbModule, "checkDatabaseHealth").mockResolvedValueOnce({ ok: true, latencyMs: 5 });
      vi.spyOn(redisModule, "checkRedisHealth").mockResolvedValueOnce({
        ok: false,
        latencyMs: 10,
        error: "ECONNREFUSED",
      });

      const degradedRes = await GET();
      expect(degradedRes.status).toBe(503);
      const degradedBody = await degradedRes.json();
      expect(degradedBody.status).toBe("degraded");
      expect(degradedBody.services.redis.status).toBe("down");
    });
  });
});
