import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export interface StoredFileResult {
  key: string;
  url: string;
  contentType: string;
  sizeBytes: number;
}

export interface StorageProvider {
  save(input: {
    buffer: Buffer;
    contentType: string;
    folder?: string;
  }): Promise<StoredFileResult>;
  read(key: string): Promise<{ buffer: Buffer; contentType: string } | null>;
  delete(key: string): Promise<void>;
}

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const EXTENSION_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

/**
 * Inspects file magic bytes to verify the binary payload is a genuine JPEG, PNG, or WebP image.
 */
export function detectImageMimeFromBytes(buffer: Buffer): string | null {
  if (buffer.byteLength < 8) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buffer.byteLength >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

function assertSafeKey(key: string): string {
  const normalized = key.replace(/\\/g, "/").replace(/^\/+/, "");
  if (
    !normalized ||
    normalized.includes("..") ||
    normalized.includes("\0") ||
    !/^[a-zA-Z0-9/_-]+\.[a-zA-Z0-9]+$/.test(normalized)
  ) {
    throw new Error("Invalid storage key");
  }
  return normalized;
}

/**
 * Stores uploaded card images on the server disk inside a persistent Docker volume.
 * Implements StorageProvider so switching to Cloudflare R2 or S3 later only requires
 * swapping this class behind getStorageProvider().
 */
export class LocalVolumeStorageProvider implements StorageProvider {
  private readonly baseDir: string;
  private readonly publicBaseUrl: string;

  constructor(baseDir?: string, publicBaseUrl = "/api/uploads") {
    this.baseDir = path.resolve(
      baseDir || process.env.UPLOAD_STORAGE_DIR || path.join(process.cwd(), "storage", "uploads"),
    );
    this.publicBaseUrl = publicBaseUrl.replace(/\/+$/, "");
  }

  private resolveSafePath(key: string): string {
    const safeKey = assertSafeKey(key);
    const fullPath = path.resolve(this.baseDir, safeKey);
    const relative = path.relative(this.baseDir, fullPath);
    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      throw new Error("Path traversal blocked");
    }
    return fullPath;
  }

  async save(input: {
    buffer: Buffer;
    contentType: string;
    folder?: string;
  }): Promise<StoredFileResult> {
    const ext = ALLOWED_MIME_EXTENSIONS[input.contentType];
    if (!ext) {
      throw new Error("Unsupported image type. Allowed: JPEG, PNG, WebP.");
    }
    if (input.buffer.byteLength === 0 || input.buffer.byteLength > MAX_UPLOAD_BYTES) {
      throw new Error("Image must be between 1 byte and 2 MB.");
    }

    const detectedMime = detectImageMimeFromBytes(input.buffer);
    if (!detectedMime || detectedMime !== input.contentType) {
      throw new Error("File content does not match an allowed JPEG, PNG, or WebP image.");
    }

    const folder = (input.folder || "cards").replace(/[^a-zA-Z0-9_-]/g, "");
    const fileName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
    const key = folder ? `${folder}/${fileName}` : fileName;
    const targetPath = this.resolveSafePath(key);

    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, input.buffer);

    return {
      key,
      url: `${this.publicBaseUrl}/${key}`,
      contentType: input.contentType,
      sizeBytes: input.buffer.byteLength,
    };
  }

  async read(key: string): Promise<{ buffer: Buffer; contentType: string } | null> {
    const targetPath = this.resolveSafePath(key);
    try {
      const buffer = await fs.readFile(targetPath);
      const ext = path.extname(targetPath).toLowerCase();
      return {
        buffer,
        contentType: EXTENSION_TO_MIME[ext] || "application/octet-stream",
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return null;
      }
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    const targetPath = this.resolveSafePath(key);
    try {
      await fs.unlink(targetPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }
    }
  }
}

let cachedProvider: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  if (!cachedProvider) {
    // Future swap point: if (process.env.STORAGE_DRIVER === "s3") return new S3StorageProvider();
    cachedProvider = new LocalVolumeStorageProvider();
  }
  return cachedProvider;
}
