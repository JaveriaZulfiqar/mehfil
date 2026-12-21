import Link from "next/link";
import { HeroArt, Jhalar, TruckBand } from "@/components/truck-art";

export default function NotFound() {
  return (
    <div className="backdrop-art min-h-screen">
      <TruckBand />
      <header className="hero-art px-4 py-10 text-center">
        <HeroArt type="trip" className="mx-auto h-28 w-44" />
        <h1 className="mt-2 text-5xl pop-title font-bold text-white">Raasta nahi mila</h1>
        <p className="mt-1 opacity-95">This page does not exist, or it is not for you.</p>
      </header>
      <Jhalar />
      <main className="mx-auto max-w-md px-4 py-10 text-center">
        <p>If someone sent you a link to an event, open that link again. It is personal to you.</p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground shadow-[4px_4px_0_var(--c2)]">
          Go to Mehfil home
        </Link>
      </main>
    </div>
  );
}
