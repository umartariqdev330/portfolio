import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

/** The monogram, inlined so the image renderer needs no network request. */
const logo = `data:image/png;base64,${readFileSync(
  path.join(process.cwd(), "public/images/brand/mark-light.png"),
).toString("base64")}`;

export const ogSize = { width: 1200, height: 630 };

const colors = {
  bg: "#08090b",
  surface: "#15181c",
  line: "rgba(255,255,255,0.12)",
  fg: "#ededef",
  muted: "#a3a6ad",
  accent: "#6ee7c8",
};

/** Shared Open Graph layout: title block on the left, a small pipeline on the right. */
export function renderOgImage({
  eyebrow,
  title,
  subtitle,
  pipeline,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  pipeline: string[];
}) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        padding: 72,
        background: colors.bg,
        backgroundImage: `linear-gradient(${colors.line} 1px, transparent 1px), linear-gradient(90deg, ${colors.line} 1px, transparent 1px)`,
        backgroundSize: "60px 60px",
        fontFamily: "sans-serif",
        color: colors.fg,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(135deg, rgba(110,231,200,0.16), rgba(122,162,255,0.06) 40%, transparent 65%)",
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={56} height={54} alt="" />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontSize: 22,
              color: colors.muted,
              letterSpacing: 3,
            }}
          >
            <div style={{ width: 12, height: 12, borderRadius: 9999, background: colors.accent }} />
            {eyebrow.toUpperCase()}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: title.length > 40 ? 58 : 76,
              fontWeight: 700,
              letterSpacing: -2,
              lineHeight: 1.05,
              maxWidth: 720,
            }}
          >
            {title}
          </div>
          <div style={{ marginTop: 24, fontSize: 30, color: colors.accent }}>{subtitle}</div>
        </div>
        <div style={{ fontSize: 22, color: colors.muted }}>Muhammad Umar Tariq · AI Engineer</div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: 280,
        }}
      >
        {pipeline.map((step, i) => (
          <div
            key={step}
            style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
          >
            <div
              style={{
                display: "flex",
                padding: "14px 26px",
                borderRadius: 14,
                border: `2px solid ${i === pipeline.length - 1 ? colors.accent : colors.line}`,
                background: i === pipeline.length - 1 ? "rgba(110,231,200,0.12)" : colors.surface,
                color: i === pipeline.length - 1 ? colors.accent : colors.fg,
                fontSize: 24,
                fontFamily: "monospace",
              }}
            >
              {step}
            </div>
            {i < pipeline.length - 1 && (
              <div style={{ width: 2, height: 28, background: colors.accent, opacity: 0.6 }} />
            )}
          </div>
        ))}
      </div>
    </div>,
    ogSize,
  );
}
