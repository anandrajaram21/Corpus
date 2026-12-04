import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";

export const alt = `${siteConfig.name} - ${siteConfig.tagline}`;
export const size = { height: 630, width: 1200 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const bars = [38, 46, 41, 55, 60, 52, 68, 74, 70, 82, 88, 96];

  return new ImageResponse(
    <div
      style={{
        background: "linear-gradient(135deg, #0b1416 0%, #0f2a2c 100%)",
        color: "#f2f7f7",
        display: "flex",
        fontFamily: "sans-serif",
        height: "100%",
        justifyContent: "space-between",
        padding: "72px 80px",
        width: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: 620,
        }}
      >
        <div style={{ alignItems: "center", display: "flex", gap: 20 }}>
          <div
            style={{
              alignItems: "center",
              background: "#2bb3a3",
              borderRadius: 18,
              color: "#06201d",
              display: "flex",
              fontSize: 44,
              fontWeight: 700,
              height: 72,
              justifyContent: "center",
              width: 72,
            }}
          >
            ₹
          </div>
          <div style={{ fontSize: 48, fontWeight: 700 }}>{siteConfig.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 60, fontWeight: 700, lineHeight: 1.1 }}>
            Your goals, SIPs and returns in one private view.
          </div>
          <div style={{ color: "#9fbcbc", fontSize: 28 }}>
            Mutual funds and stocks · XIRR · Goal progress
          </div>
        </div>
      </div>
      <div
        style={{
          alignItems: "flex-end",
          display: "flex",
          gap: 12,
          height: 420,
          marginTop: 40,
        }}
      >
        {bars.map((height, index) => (
          <div
            key={index}
            style={{
              background: index === bars.length - 1 ? "#2bb3a3" : "#1f5a57",
              borderRadius: 8,
              height: `${height}%`,
              width: 24,
            }}
          />
        ))}
      </div>
    </div>,
    size,
  );
}
