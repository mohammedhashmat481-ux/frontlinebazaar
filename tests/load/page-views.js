import http from "k6/http";
import { check, sleep } from "k6";

const TARGET_URL = (__ENV.TARGET_URL || "http://127.0.0.1:8080").replace(/\/+$/, "");

// Safety guard: never allow accidental load testing against live production domain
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
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<500"],
  },
};

const PAGES = ["/", "/credit-cards", "/calculators"];

export default function () {
  const path = PAGES[Math.floor(Math.random() * PAGES.length)];
  const res = http.get(`${TARGET_URL}${path}`);

  check(res, {
    "status is 200": (r) => r.status === 200,
    "contains brand name": (r) => r.body && r.body.includes("New Frontline Bazaar"),
  });

  sleep(1);
}
