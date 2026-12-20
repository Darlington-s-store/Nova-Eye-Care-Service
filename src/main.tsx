import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// P-03 / SEC-04 — apply the preloaded Inter stylesheet. The <link> is fetched
// non-blocking from index.html and promoted to a real stylesheet here rather than
// with an inline onload handler, which the enforced CSP blocks.
const interFont = document.getElementById("inter-font") as HTMLLinkElement | null;
if (interFont) {
  interFont.rel = "stylesheet";
  interFont.removeAttribute("id");
}

createRoot(document.getElementById("root")!).render(<App />);
