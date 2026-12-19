/**
 * P-05 — build-time responsive image variants.
 *
 * vite-imagetools (wired in vite.config.ts) turns each `?format=...&w=...&as=srcset`
 * import into a ready-to-use srcset string, and `?w=<max>` into a single fallback
 * URL. Widths are capped at each asset's native width so sharp never upscales.
 * Consumed by <ResponsiveImage /> below.
 */

// General eye examination — 1200x628
import generalAvif from "@/assets/general-eye.jpg?format=avif&w=480;768;1200&as=srcset";
import generalWebp from "@/assets/general-eye.jpg?format=webp&w=480;768;1200&as=srcset";
import generalJpgSet from "@/assets/general-eye.jpg?w=480;768;1200&as=srcset";
import generalJpg from "@/assets/general-eye.jpg?w=1200";

// Public eye health / glaucoma screening — 1811x1062
import publicAvif from "@/assets/public-eye-health.jpg?format=avif&w=480;768;1200;1811&as=srcset";
import publicWebp from "@/assets/public-eye-health.jpg?format=webp&w=480;768;1200;1811&as=srcset";
import publicJpgSet from "@/assets/public-eye-health.jpg?w=480;768;1200;1811&as=srcset";
import publicJpg from "@/assets/public-eye-health.jpg?w=1811";

// Contact lens fitting — 284x177 (small: single variant)
import lensAvif from "@/assets/contact-lens-services.jpg?format=avif";
import lensWebp from "@/assets/contact-lens-services.jpg?format=webp";
import lensJpg from "@/assets/contact-lens-services.jpg";

// DVLA eye testing — 562x276
import dvlaAvif from "@/assets/dvla-eye-testing.jpg?format=avif&w=480;562&as=srcset";
import dvlaWebp from "@/assets/dvla-eye-testing.jpg?format=webp&w=480;562&as=srcset";
import dvlaJpgSet from "@/assets/dvla-eye-testing.jpg?w=480;562&as=srcset";
import dvlaJpg from "@/assets/dvla-eye-testing.jpg?w=562";

// Binocular vision services — 800x1066
import binoAvif from "@/assets/binocular-vision-services.jpg?format=avif&w=480;800&as=srcset";
import binoWebp from "@/assets/binocular-vision-services.jpg?format=webp&w=480;800&as=srcset";
import binoJpgSet from "@/assets/binocular-vision-services.jpg?w=480;800&as=srcset";
import binoJpg from "@/assets/binocular-vision-services.jpg?w=800";

// Corporate eye health — 300x225 (small: single variant)
import corpAvif from "@/assets/corporate-eye-health-services.jpg?format=avif";
import corpWebp from "@/assets/corporate-eye-health-services.jpg?format=webp";
import corpJpg from "@/assets/corporate-eye-health-services.jpg";

// Low vision rehabilitation — 1066x630
import lowAvif from "@/assets/low-vision-rehabilitation.jpg?format=avif&w=480;768;1066&as=srcset";
import lowWebp from "@/assets/low-vision-rehabilitation.jpg?format=webp&w=480;768;1066&as=srcset";
import lowJpgSet from "@/assets/low-vision-rehabilitation.jpg?w=480;768;1066&as=srcset";
import lowJpg from "@/assets/low-vision-rehabilitation.jpg?w=1066";

export interface ResponsiveImageData {
  sources: { type: string; srcSet: string }[];
  src: string;
  srcSet?: string;
  sizes: string;
  width: number;
  height: number;
}

/** Cards render at most ~1/3 viewport on desktop, full width on mobile. */
const CARD_SIZES = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw";

const card = (
  avif: string,
  webp: string,
  jpgSet: string | undefined,
  jpg: string,
  width: number,
  height: number,
): ResponsiveImageData => ({
  sources: [
    { type: "image/avif", srcSet: avif },
    { type: "image/webp", srcSet: webp },
  ],
  src: jpg,
  srcSet: jpgSet,
  sizes: CARD_SIZES,
  width,
  height,
});

/** Slug → responsive sources, mirroring serviceImageMap in service-images.ts. */
export const serviceResponsiveMap: Record<string, ResponsiveImageData> = {
  "general-eye-examination": card(generalAvif, generalWebp, generalJpgSet, generalJpg, 1200, 628),
  "contact-lens-fitting": card(lensAvif, lensWebp, undefined, lensJpg, 284, 177),
  "glaucoma-screening": card(publicAvif, publicWebp, publicJpgSet, publicJpg, 1811, 1062),
  "dvla-eye-test": card(dvlaAvif, dvlaWebp, dvlaJpgSet, dvlaJpg, 562, 276),
  "binocular-vision-services": card(binoAvif, binoWebp, binoJpgSet, binoJpg, 800, 1066),
  "corporate-eye-health": card(corpAvif, corpWebp, undefined, corpJpg, 300, 225),
  "low-vision-rehabilitation": card(lowAvif, lowWebp, lowJpgSet, lowJpg, 1066, 630),
  "public-eye-health": card(publicAvif, publicWebp, publicJpgSet, publicJpg, 1811, 1062),
};
