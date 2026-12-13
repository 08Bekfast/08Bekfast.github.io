import data from "@/data/photos.json";

/**
 * Trek photos. To add your own: put the full image and a ~360px thumbnail in
 * public/photos/, then add an entry to src/data/photos.json with the real EXIF.
 * width/height are the pixel size (used for layout before the image loads).
 */
export type Photo = {
  id: string;
  file: string;
  thumb: string;
  title: string;
  location: string;
  altitude: number;
  focal: string;
  aperture: string;
  shutter: string;
  iso: number;
  date: string;
  width: number;
  height: number;
};

export const photos = data as Photo[];
export const exif = (p: Photo) => `${p.focal} · ${p.aperture} · ${p.shutter} · ISO ${p.iso} · ${p.altitude.toLocaleString("en-US")}m`;
export const photoById = (id: string) => photos.find((p) => p.id === id);
