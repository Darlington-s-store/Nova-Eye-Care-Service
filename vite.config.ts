import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import { imagetools } from "vite-imagetools";
import obfuscator from "vite-plugin-javascript-obfuscator";
import path from "path";
import fs from "fs";
import { execSync } from "child_process";

// DEP-01 — non-sensitive release/version marker. The build identity (short commit
// hash + build time) is emitted into the HTML as <meta name="build-id"> and as a
// /version.json asset, so a deployed release can be verified against the approved
// commit. No secrets or infrastructure details are exposed.
const buildInfo = (() => {
  let commit = "unknown";
  try {
    commit = execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
    // DEP-01 — if the working tree has uncommitted changes, the built source is
    // NOT the committed tree, so flag it. Without this the marker would report a
    // commit that does not yet contain these fixes and could be mistaken for the
    // deployed revision.
    const dirty = execSync("git status --porcelain", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
    if (dirty) commit = `${commit}-dirty`;
  } catch {
    // Not a git checkout — fall back to a timestamp-only marker.
  }
  return { commit, builtAt: new Date().toISOString() };
})();

const buildInfoPlugin: Plugin = {
  name: "nova-build-info",
  transformIndexHtml(html) {
    return {
      html,
      tags: [
        {
          tag: "meta",
          attrs: {
            name: "build-id",
            content: `${buildInfo.commit}+${buildInfo.builtAt}`,
          },
          injectTo: "head",
        },
      ],
    };
  },
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "version.json",
      source: JSON.stringify(buildInfo, null, 2),
    });
  },
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isAdmin = mode === "admin" || process.env.VITE_APP_TARGET === "admin";

  const adminRenamePlugin: Plugin = {
    name: "admin-rename-html",
    closeBundle() {
      if (isAdmin) {
        const outDir = path.resolve(__dirname, "dist-admin");
        const adminHtmlPath = path.join(outDir, "admin.html");
        const indexHtmlPath = path.join(outDir, "index.html");
        if (fs.existsSync(adminHtmlPath)) {
          fs.copyFileSync(adminHtmlPath, indexHtmlPath);
        }
      }
    },
  };

  return {
    server: {
      host: "::",
      port: isAdmin ? 8081 : 8080,
      hmr: {
        overlay: false,
      },
    },
    plugins: [
      imagetools(),
      react(),
      buildInfoPlugin,
      // Production-only code obfuscation. vite-imagetools/react run first, then this
      // `enforce: post` transform rewrites each FIRST-PARTY module (node_modules is
      // excluded) so the shipped app logic is renamed/encoded, while third-party
      // library internals stay intact.
      obfuscator({
        apply: "build",
        exclude: [/node_modules/],
        options: {
          // Vite needs literal dynamic imports to discover lazy routes and map code.
          ignoreImports: true,
          compact: true,
          identifierNamesGenerator: "hexadecimal",
          renameGlobals: false,
          controlFlowFlattening: false,
          deadCodeInjection: false,
          stringArray: true,
          stringArrayThreshold: 0.5,
          stringArrayEncoding: ["base64"],
          stringArrayCallsTransform: false,
          splitStrings: false,
          numbersToExpressions: false,
          simplify: true,
          transformObjectKeys: false,
          unicodeEscapeSequence: false,
          selfDefending: false,
          debugProtection: false,
          disableConsoleOutput: true,
        },
      }),
      adminRenamePlugin,
    ],
    build: {
      sourcemap: false,
      outDir: isAdmin ? "dist-admin" : "dist",
      rollupOptions: {
        input: isAdmin
          ? path.resolve(__dirname, "admin.html")
          : path.resolve(__dirname, "index.html"),
      },
    },
    esbuild: {
      legalComments: "none",
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
  };
});
