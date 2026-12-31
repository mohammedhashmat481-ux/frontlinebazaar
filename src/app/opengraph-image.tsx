import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FFFFFF",
          padding: "72px",
          border: "12px solid #F8FAFC",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              backgroundColor: "#1D4ED8",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "28px",
              fontWeight: 800,
            }}
          >
            N
          </div>
          <span style={{ fontSize: "30px", fontWeight: 700, color: "#0F172A" }}>
            New Frontline Bazaar
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              color: "#0F172A",
              lineHeight: 1.1,
            }}
          >
            Loans, Credit Cards &amp; Calculators
          </div>
          <div style={{ fontSize: "28px", color: "#475569", maxWidth: "900px" }}>
            Compare options, estimate your monthly EMI or loan eligibility, and submit a
            simple inquiry online.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #E2E8F0",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#1D4ED8",
            fontWeight: 600,
          }}
        >
          <span>newfrontlinebazaar.in</span>
          <span style={{ color: "#059669" }}>Independent Lead Platform</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
