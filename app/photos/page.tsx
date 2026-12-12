import type { Metadata } from "next";
import { PhotoGallery } from "@/components/photo-gallery";
import { photos } from "@/lib/photos";

export const metadata: Metadata = { title: "Photos" };

export default function PhotosPage() {
  const highest = Math.max(...photos.map((p) => p.altitude));
  return (
    <>
      <header className="grid border-b border-line md:grid-cols-12">
        <div className="px-4 pb-12 pt-10 md:col-span-8 md:border-r md:border-line md:px-8 md:pb-16 md:pt-14">
          <p lang="ja" className="meta mb-10 normal-case tracking-normal text-muted">
            写真
          </p>
          <h1 className="text-[44px] font-medium leading-none md:text-[72px]">Photographs</h1>
          <p className="mt-5 max-w-md text-[16px] text-muted">Frames from treks in the Western Ghats and the Himalaya. Select any frame to view it full screen.</p>
        </div>
        <dl className="md:col-span-4">
          {[
            ["Frames", String(photos.length).padStart(2, "0")],
            ["Highest", `${highest.toLocaleString("en-US")} m`],
            ["Ranges", "Ghats · Himalaya"],
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-[6rem_1fr] items-baseline border-b border-line px-4 py-3.5 last:border-b-0 md:px-6">
              <dt className="meta text-muted">{k}</dt>
              <dd className="meta text-fg">{v}</dd>
            </div>
          ))}
        </dl>
      </header>
      <PhotoGallery photos={photos} />
    </>
  );
}
