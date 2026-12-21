import { Jhalar, TruckBand } from "@/components/truck-art";

export const metadata = { title: "Offline · Mehfil" };

export default function OfflinePage() {
  return (
    <div className="backdrop-art min-h-screen">
      <TruckBand />
      <header className="hero-art px-4 py-10 text-center">
        <h1 className="text-5xl pop-title font-bold text-white">You are offline</h1>
        <p className="mt-2 opacity-95">Mehfil needs the internet to show your event.</p>
      </header>
      <Jhalar />
      <main className="mx-auto max-w-md px-4 py-10 text-center">
        <p className="text-lg">Check your mobile data or Wi-Fi, then reload. Photos you were uploading will need to be added again.</p>
        <p lang="ur" className="mt-3 text-muted">
          انٹرنیٹ دوبارہ چلنے پر صفحہ ریفریش کریں
        </p>
      </main>
    </div>
  );
}
