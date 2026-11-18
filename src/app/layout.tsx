import type { Metadata, Viewport } from "next";
// Fonts are self-hosted (no build-time call to Google Fonts), so builds work offline and on Vercel.
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-nastaliq-urdu";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mehfil: ek QR, poori mehfil",
  description:
    "One QR, the whole gathering. Photos, team chat, schedule and money for shadi, trips, seminars and family dawats, themed to the occasion.",
};

export const viewport: Viewport = { themeColor: "#b3123e" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
