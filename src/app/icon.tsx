import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** App icon: a painted-truck flower on crimson. */
export default function Icon() {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#c8102e", borderRadius: 96 }}>
        <div style={{ position: "relative", width: 360, height: 360, display: "flex" }}>
          {petals.map((a) => (
            <div
              key={a}
              style={{
                position: "absolute",
                left: 140,
                top: 0,
                width: 80,
                height: 170,
                borderRadius: 80,
                background: a % 90 === 0 ? "#ffb400" : "#ffffff",
                transformOrigin: "40px 180px",
                transform: `rotate(${a}deg)`,
              }}
            />
          ))}
          <div style={{ position: "absolute", left: 120, top: 120, width: 120, height: 120, borderRadius: 60, background: "#d6247a", border: "10px solid #fff" }} />
        </div>
      </div>
    ),
    size,
  );
}
