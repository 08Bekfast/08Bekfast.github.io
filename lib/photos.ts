import data from "@/data/photos.json";

export type Photo = {
  id: string;
  /** Path under /public, e.g. "/photos/kedarkantha.jpg". Empty = placeholder frame. */
  src: string;
  title: string;
  location: string;
  altitude: number;
  date: string;
  camera: string;
  focal: string;
  aperture: string;
  shutter: string;
  iso: number;
  width: number;
  height: number;
};

export const photos = data as Photo[];

export const exifLine = (p: Photo) =>
  [`${p.altitude.toLocaleString("en-US")} m`, p.focal, p.aperture.replace("f/", "ƒ/"), `${p.shutter}s`, `ISO ${p.iso}`].join("  ·  ");

export const formatDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
