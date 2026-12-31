import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import {
  dispatchCrmWebhook,
  signCrmPayload,
  type CrmWebhookPayload,
} from "@/lib/crm";

const SAMPLE_PAYLOAD: CrmWebhookPayload = {
  referenceNumber: "NFB-20261228-CRM001",
  leadType: "LOAN",
  fullName: "Test User",
  mobile: "9000000000",
  email: "test@example.com",
  city: "Mumbai",
  pinCode: "400001",
  productName: "Personal Loan",
  loanAmount: 500_000,
  employmentType: "SALARIED",
  monthlyIncome: 50_000,
  calculatorData: null,
  createdAt: "2026-12-28T12:00:00.000Z",
  source: "newfrontlinebazaar.in",
};

const SECRET = "test_crm_webhook_secret_key_12345";

describe("CRM webhook integration (mock HTTP server)", () => {
  const servers: http.Server[] = [];

  afterEach(async () => {
    await Promise.all(
      servers.splice(0).map(
        (srv) =>
          new Promise<void>((resolve) => {
            srv.close(() => resolve());
          }),
      ),
    );
  });

  async function startMockServer(
    handler: (req: http.IncomingMessage, body: string, res: http.ServerResponse) => void,
  ): Promise<string> {
    const server = http.createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (c) => chunks.push(Buffer.from(c)));
      req.on("end", () => handler(req, Buffer.concat(chunks).toString("utf8"), res));
    });
    servers.push(server);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address() as AddressInfo;
    return `http://127.0.0.1:${addr.port}/webhook`;
  }

  it("sends valid HMAC-SHA256 signature and Idempotency-Key and returns SENT on 200", async () => {
    let verifiedSignature = false;
    let receivedIdemKey = "";
    let receivedSource = "";

    const url = await startMockServer((req, body, res) => {
      const ts = String(req.headers["x-nfb-timestamp"] || "");
      const sig = String(req.headers["x-nfb-signature"] || "");
      receivedIdemKey = String(req.headers["idempotency-key"] || "");
      const expectedSig = signCrmPayload(SECRET, ts, body);
      verifiedSignature = sig === expectedSig;
      receivedSource = (JSON.parse(body) as { source: string }).source;
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ received: true }));
    });

    const result = await dispatchCrmWebhook(SAMPLE_PAYLOAD, {
      url,
      secret: SECRET,
      baseDelayMs: 10,
    });

    expect(result).toEqual({ status: "SENT", attempts: 1, error: null });
    expect(verifiedSignature).toBe(true);
    expect(receivedIdemKey).toBe("NFB-20261228-CRM001");
    expect(receivedSource).toBe("newfrontlinebazaar.in");
  });

  it("retries 500 and 429 responses and succeeds when CRM recovers", async () => {
    let calls = 0;
    const url = await startMockServer((_req, _body, res) => {
      calls += 1;
      if (calls === 1) {
        res.writeHead(500);
        res.end("server error");
        return;
      }
      if (calls === 2) {
        res.writeHead(429);
        res.end("rate limited");
        return;
      }
      res.writeHead(202);
      res.end("accepted");
    });

    const result = await dispatchCrmWebhook(SAMPLE_PAYLOAD, {
      url,
      secret: SECRET,
      maxAttempts: 3,
      baseDelayMs: 10,
    });

    expect(result).toEqual({ status: "SENT", attempts: 3, error: null });
    expect(calls).toBe(3);
  });

  it("does not retry non-429 4xx responses and records FAILED", async () => {
    let calls = 0;
    const url = await startMockServer((_req, _body, res) => {
      calls += 1;
      res.writeHead(400);
      res.end("bad request");
    });

    const result = await dispatchCrmWebhook(SAMPLE_PAYLOAD, {
      url,
      secret: SECRET,
      maxAttempts: 3,
      baseDelayMs: 10,
    });

    expect(calls).toBe(1);
    expect(result.status).toBe("FAILED");
    expect(result.attempts).toBe(1);
    expect(result.error).toContain("400");
  });
});
