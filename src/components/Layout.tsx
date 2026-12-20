import { ReactNode, Suspense, lazy, useEffect, useState } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { AnnouncementBanner } from "./AnnouncementBanner";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "react-router-dom";
import { usePageMeta } from "@/lib/seo";

// P-04 — The chat/voice concierge is a large first-party module (speech synthesis,
// speech recognition, the whole conversation UI). It is not needed for first paint,
// so it is code-split into its own chunk and only mounted once the browser is idle
// (or, as a fallback, a couple of seconds after load). The public landing page no
// longer pays for this JavaScript during the initial load.
const ChatWidget = lazy(() => import("./ChatWidget").then((m) => ({ default: m.ChatWidget })));

export const Layout = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const [showChat, setShowChat] = useState(false);

  // SEO-01 — keep <title>/description/canonical in sync with the public route.
  usePageMeta();

  useEffect(() => {
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(() => setShowChat(true), { timeout: 4000 });
      return () => w.cancelIdleCallback?.(id);
    }

    const id = window.setTimeout(() => setShowChat(true), 2500);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background selection:bg-primary/10 selection:text-primary">
      <AnnouncementBanner />
      <Navbar />
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="flex-1"
        >
          {children}
        </motion.main>
      </AnimatePresence>
      <Footer />
      {showChat && (
        <Suspense fallback={null}>
          <ChatWidget />
        </Suspense>
      )}
    </div>
  );
};
