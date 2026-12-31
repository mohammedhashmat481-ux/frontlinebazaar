import http from "k6/http";
import { check, sleep } from "k6";

const TARGET_URL = (__ENV.TARGET_URL || "http://127.0.0.1:8080").replace(/\/+$/, "");

if (
  TARGET_URL.includes("://newfrontlinebazaar.in") ||
  TARGET_URL.includes("://www.newfrontlinebazaar.in")
) {
  throw new Error(
    "Refusing to run k6 load test against live production domain. Point TARGET_URL to staging.",
  );
}

export const options = {
  stages: [
    { duration: "30s", target: 50 },
    { duration: "1m", target: 50 },
    { duration: "30s", target: 100 },
    { duration: "1m", target: 100 },
    { duration: "30s", target: 200 },
    { duration: "1m", target: 200 },
    { duration: "30s", target: 500 },
    { duration: "1m", target: 500 },
    { duration: "30s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.02"],
    http_req_duration: ["p(95)<800"],
  },
};

function randomUuidV4() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function () {
  const uniqueSuffix = String(100000000 + Math.floor(Math.random() * 899999999));
  const payload = JSON.stringify({
    leadType: "CALCULATOR",
    idempotencyKey: randomUuidV4(),
    fullName: "Staging Load User",
    mobile: `9${uniqueSuffix}`,
    city: "Staging City",
    consent: true,
    turnstileToken: __ENV.TURNSTILE_TEST_TOKEN || "",
    website: "",
    calculatorInput: {
      calculatorType: "EMI",
      loanAmount: 500000,
      yearlyRate: 10,
      tenureMonths: 36,
    },
  });

  const res = http.post(`${TARGET_URL}/api/leads`, payload, {
    headers: {
      "Content-Type": "application/json",
      Origin: TARGET_URL,
    },
  });

  check(res, {
    "status is 201 or 429": (r) => r.status === 201 || r.status === 429,
  });

  sleep(1);
}
