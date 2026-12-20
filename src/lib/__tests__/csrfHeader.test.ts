import { expect, it } from "vitest";
import api from "@/lib/api";

it("restores the CSRF header across origins without storing the session token", async () => {
  const csrf = "a".repeat(48);
  await api.get("/auth/session", {
    adapter: async config => ({
      data: { id: "test" }, status: 200, statusText: "OK", config,
      headers: { "x-csrf-token": csrf }
    })
  });
  await api.post("/auth/logout", {}, {
    adapter: async config => {
      expect(config.withCredentials).toBe(true);
      expect(config.headers.get("X-CSRF-Token")).toBe(csrf);
      expect(config.headers.has("Authorization")).toBe(false);
      return { data: {}, status: 200, statusText: "OK", config, headers: {} };
    }
  });
});
