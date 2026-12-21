import type { Metadata, Viewport } from "next";
// Fonts are self-hosted (no build-time call to Google Fonts), so builds work offline and on Vercel.
import "@fontsource-variable/inter";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/noto-nastaliq-urdu";
import "@fontsource/baloo-2/600.css";
import "@fontsource/baloo-2/700.css";
import "@fontsource/baloo-2/800.css";
import "./globals.css";
import { RegisterSW } from "@/components/register-sw";

export const metadata: Metadata = {
  title: "Mehfil: ek QR, poori mehfil",
  appleWebApp: { capable: true, title: "Mehfil", statusBarStyle: "default" },
  description:
    "One QR, the whole gathering. Photos, team chat, schedule and money for shadi, trips, seminars and family dawats, themed to the occasion.",
};

export const viewport: Viewport = { themeColor: "#c8102e" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
