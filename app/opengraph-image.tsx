import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Er. Bikash Basaula — Backend Software Engineer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const AMBER = "#e0925a";
const TEAL = "#6aa39c";
const BG = "#111216";
const TEXT = "#ececec";
const MUTED = "#8b8d94";

export default async function OpengraphImage() {
  // Satori (the renderer) supports PNG/JPEG, not WebP, so use a JPEG copy of the portrait.
  const photo = await readFile(join(process.cwd(), "public", "og-photo.jpg"));
  const photoSrc = `data:image/jpeg;base64,${photo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: BG,
          backgroundImage: `radial-gradient(circle at 0% 0%, ${AMBER}33 0%, transparent 45%), radial-gradient(circle at 100% 100%, ${TEAL}2e 0%, transparent 45%)`,
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        {/* Left: text */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, paddingRight: 48 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 56,
                height: 56,
                borderRadius: 999,
                background: `${AMBER}22`,
                border: `2px solid ${AMBER}55`,
                color: AMBER,
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              BB
            </div>
            <div style={{ display: "flex", color: MUTED, fontSize: 22, letterSpacing: 6 }}>PORTFOLIO</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", color: TEXT, fontSize: 76, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2 }}>
              Er. Bikash
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 76,
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: -2,
                backgroundImage: `linear-gradient(90deg, ${AMBER}, ${TEAL})`,
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              Basaula
            </div>
            <div style={{ display: "flex", marginTop: 24, color: TEXT, fontSize: 32, fontWeight: 600 }}>
              Backend Software Engineer
            </div>
            <div style={{ display: "flex", marginTop: 12, color: MUTED, fontSize: 24, lineHeight: 1.4, maxWidth: 560 }}>
              Secure, scalable systems with Node.js, TypeScript, PostgreSQL, Redis and AWS.
            </div>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            {["Node.js", "TypeScript", "PostgreSQL", "AWS"].map((tech) => (
              <div
                key={tech}
                style={{
                  display: "flex",
                  padding: "8px 18px",
                  borderRadius: 999,
                  border: "1px solid #2c2e35",
                  background: "#1a1b20",
                  color: MUTED,
                  fontSize: 20,
                }}
              >
                {tech}
              </div>
            ))}
          </div>
        </div>

        {/* Right: portrait */}
        <div
          style={{
            display: "flex",
            width: 400,
            height: 502,
            borderRadius: 36,
            overflow: "hidden",
            border: "2px solid #2c2e35",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoSrc} alt="" width={400} height={502} style={{ objectFit: "cover", width: "100%", height: "100%" }} />
        </div>
      </div>
    ),
    size,
  );
}
