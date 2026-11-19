import { Suspense } from "react";
import { SlideshowWall } from "@/components/slideshow-wall";
import { loadMemberPage } from "@/server/page-context";

export default function SlideshowPage({ params }: PageProps<"/e/[slug]/slideshow">) {
  return (
    <Suspense fallback={<p className="p-8 text-center">Loading…</p>}>
      <Slideshow params={params} />
    </Suspense>
  );
}

async function Slideshow({ params }: { params: PageProps<"/e/[slug]/slideshow">["params"] }) {
  const { slug } = await params;
  const { event } = await loadMemberPage(slug);
  return <SlideshowWall slug={slug} title={event.name} />;
}
