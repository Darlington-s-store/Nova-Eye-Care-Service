import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import { imagetools } from "vite-imagetools";
import obfuscator from "vite-plugin-javascript-obfuscator";
import path from "path";
import fs from "fs";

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
      // Production-only code obfuscation. vite-imagetools/react run first, then this
      // `enforce: post` transform rewrites each FIRST-PARTY module (node_modules is
      // excluded) so the shipped app logic is renamed/encoded, while third-party
      // library internals stay intact.
      obfuscator({
        apply: "build",
        exclude: [/node_modules/],
        options: {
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
