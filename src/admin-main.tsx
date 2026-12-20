import { createRoot } from "react-dom/client";
import AdminApp from "./AdminApp.tsx";
import "./index.css";

// P-03 / SEC-04 — apply the preloaded Inter stylesheet (see src/main.tsx).
const interFont = document.getElementById("inter-font") as HTMLLinkElement | null;
if (interFont) {
  interFont.rel = "stylesheet";
  interFont.removeAttribute("id");
}

createRoot(document.getElementById("root")!).render(<AdminApp />);
