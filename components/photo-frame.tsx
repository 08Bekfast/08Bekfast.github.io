import type { Photo } from "@/lib/photos";
import { Landscape } from "./landscape";

export function PhotoFrame({ photo, className = "", sizes }: { photo: Photo; className?: string; sizes?: string }) {
  return (
    <div className={`relative overflow-hidden bg-surface ${className}`} style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
      {photo.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo.src} alt={`${photo.title}, ${photo.location}`} sizes={sizes} loading="lazy" decoding="async" className="h-full w-full object-cover" draggable={false} />
      ) : (
        <>
          <Landscape seed={photo.id} ratio={photo.width / photo.height} />
          <span className="meta absolute left-2.5 top-2 text-[9px] text-muted">Placeholder · {photo.width}:{photo.height}</span>
        </>
      )}
    </div>
  );
}
