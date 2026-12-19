import { useState } from "react";
import { MapPin, Navigation, MapIcon } from "lucide-react";

interface MapEmbedProps {
  /** Accessible title for the map iframe. */
  title: string;
  /** Address, coordinates or Plus Code used for both the embed and directions. */
  mapQuery: string;
  /** Optional address label shown on the facade. */
  address?: string;
  /** Sizing / radius classes for the wrapper. */
  className?: string;
  /** Optional image filter applied to the live iframe (design parity). */
  filter?: string;
}

/**
 * P-02 — Fast location facade.
 *
 * The previous implementation mounted the Google Maps iframe immediately, so the
 * Maps scripts (~840 KiB transfer, ~475 KiB unused in the mobile diagnostic) were
 * pulled during the initial load even though most visitors never interact with the
 * map. This facade renders only a lightweight, owned illustration plus clinic
 * address and never requests any third-party map code until the visitor explicitly
 * asks for it ("Load interactive map") or taps "Get directions".
 *
 * The iframe is instantiated exactly once (single `loaded` flag), so layout/route
 * remounts cannot double-load the Maps library.
 */
export const MapEmbed = ({
  title,
  mapQuery,
  address,
  className = "",
  filter,
}: MapEmbedProps) => {
  const [loaded, setLoaded] = useState(false);

  const query = mapQuery || "6.69796,-1.70304";
  const encoded = encodeURIComponent(query);
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encoded}`;
  const embedSrc = `https://maps.google.com/maps?q=${encoded}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className={`relative w-full overflow-hidden bg-slate-100 ${className}`}>
      {loaded ? (
        <iframe
          title={title}
          src={embedSrc}
          className="absolute inset-0 h-full w-full"
          style={{ border: 0, filter }}
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center gap-4 p-6 bg-[radial-gradient(circle_at_20%_30%,hsl(var(--primary)/0.10)_1.5px,transparent_1.5px)] [background-size:22px_22px] bg-slate-50">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 text-primary">
            <MapPin className="h-7 w-7" />
          </div>

          <div className="max-w-sm space-y-1">
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Visit Us</p>
            {address && <p className="text-sm font-bold text-foreground leading-snug">{address}</p>}
            <p className="text-xs text-muted-foreground">
              The interactive Google map loads only when you ask for it — no third-party map code is
              fetched until then.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setLoaded(true)}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-sm hover:bg-primary/90 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <MapIcon className="h-4 w-4" />
              Load interactive map
            </button>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-primary/25 bg-white text-primary font-bold text-sm hover:bg-primary/5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Navigation className="h-4 w-4" />
              Get directions
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
