import { useEffect, useRef, useState } from "react";
import { CLINIC } from "@/lib/clinic";
import { Aperture } from "lucide-react";
import exterior from "@/assets/clinic-exterior.png";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import "leaflet/dist/leaflet.css";

interface MapEmbedProps {
  title: string;
  mapQuery: string;
  address?: string;
  filter?: string;
}

const token = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN?.trim();

// Frame the storefront above the controls in the supplied screenshot.
function ExteriorPhoto() {
  return (
    <span className="relative block aspect-[500/162] overflow-hidden">
      <img src={exterior} alt="NOVA Eye Care entrance at Kan Royal Filling Station"
        loading="lazy" width={507} height={231}
        className="absolute left-[-0.6%] top-[-6.17%] w-[101.4%] max-w-none" />
    </span>
  );
}

export const MapEmbed = ({ title, mapQuery, address, filter }: MapEmbedProps) => {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, retry] = useState(0);
  const query = mapQuery.trim() || CLINIC.mapQuery;

  useEffect(() => {
    const node = container.current;
    if (!node) return;
    let disposed = false;
    let map: import("leaflet").Map | undefined;
    let timer: number;
    const resize = new ResizeObserver(() => map?.invalidateSize());
    setStatus("loading");

    async function start() {
      if (!node || disposed) return;
      timer = window.setTimeout(() => !disposed && setStatus("error"), 15000);
      try {
        if (!token) throw new Error("Missing map token");
        const L = await import("leaflet");
        if (disposed) return;
        const parts = query.split(",").map(value => value.trim());
        const [lat, lng] = parts.map(Number);
        const center: [number, number] =
          parts.length === 2 && parts.every(Boolean) && Math.abs(lat) <= 85 && Math.abs(lng) <= 180
            ? [lat, lng] : [CLINIC.coordinates.lat, CLINIC.coordinates.lng];
        map = L.map(node, { scrollWheelZoom: false }).setView(center, 16);
        resize.observe(node);
        map.attributionControl.setPrefix(false);
        const tiles = L.tileLayer(
          "https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}?access_token=" + encodeURIComponent(token),
          {
            maxZoom: 20,
            attribution: '<a href="https://www.mapbox.com/about/maps/">© Mapbox</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://www.mapbox.com/map-feedback/">Improve this map</a>',
          }
        );
        tiles.once("tileload", () => {
          window.clearTimeout(timer);
          if (!disposed) setStatus("ready");
        });
        tiles.addTo(map);
        L.marker(center, {
          title, alt: title,
          icon: L.divIcon({
            className: "",
            html: '<div class="h-8 w-8 -rotate-45 rounded-full rounded-bl-none bg-primary border-4 border-white shadow-lg"></div>',
            iconSize: [32, 32], iconAnchor: [16, 38],
          }),
        }).addTo(map);
      } catch {
        if (!disposed) setStatus("error");
      }
    }

    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        void start();
      }
    }, { rootMargin: "300px" });
    observer.observe(node);
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      observer.disconnect();
      resize.disconnect();
      map?.remove();
    };
  }, [query, title, attempt]);

  return (
    <div className="isolate overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" aria-label="See photos of NOVA Eye Care" className="relative block w-full focus-visible:outline-offset-[-4px]">
            <ExteriorPhoto />
            <span className="absolute bottom-3 left-4 flex h-10 items-center gap-2 rounded-lg bg-black/75 pr-3 text-base font-medium text-white hover:bg-black/90">
              <span className="-ml-1 grid h-11 w-11 place-items-center rounded-full bg-white text-black">
                <Aperture aria-hidden="true" size={24} />
              </span>
              See photos
            </span>
          </button>
        </DialogTrigger>
        <DialogContent className="w-[94vw] max-w-4xl overflow-hidden rounded-xl p-0 pb-4">
          <DialogTitle className="px-5 pt-4">{title}</DialogTitle>
          <ExteriorPhoto />
          <p className="px-5 text-sm">{address || CLINIC.address}</p>
        </DialogContent>
      </Dialog>
      <div className="relative isolate h-[300px] w-full overflow-hidden bg-slate-100">
        <div ref={container} role="region" aria-label={title} className="absolute inset-0 z-0" style={{ filter }} />
        {status !== "ready" && (
          <div role="status" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-slate-50 px-6 pb-16 text-center text-slate-800">
            {status === "loading" ? "Loading map…" : (
              <>
                <p>Map unavailable. {address}</p>
                <div className="flex gap-5 font-semibold text-primary underline">
                  <button type="button" onClick={() => retry(n => n + 1)}>Retry</button>
                  <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer">Get directions</a>
                </div>
              </>
            )}
        </div>
      )}
      </div>
      <a className="block py-3 text-center text-sm font-bold text-primary hover:underline"
        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`}
        target="_blank" rel="noopener noreferrer">Get Directions</a>
    </div>
  );
};
