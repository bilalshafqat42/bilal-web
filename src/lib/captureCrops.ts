import crops from "@/data/captureCrops.json";

/**
 * Cropped copies of tall full-page captures, cut by scripts/capture-crops.mjs:
 * the centre square (service-page proof thumbnails) and the top (portfolio
 * cards with `focus: "top"`). Each is the part already shown on screen, so
 * using it changes the download, not the picture.
 */
export const captureCrops = crops as Record<
  string,
  { square: { src: string; size: number }; top: { src: string; width: number; height: number } }
>;
