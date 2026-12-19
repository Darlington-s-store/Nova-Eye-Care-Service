import { beforeEach, describe, expect, it } from "vitest";
import {
  AUTH_STORAGE_KEYS,
  purgeLegacyAuthStorage,
  clearAuthFlowStorage,
} from "@/lib/api";

const LEGACY_KEYS = ["signup_data", "signup_otp_token", "reset_otp"];

beforeEach(() => {
  sessionStorage.clear();
});

describe("AUTH_STORAGE_KEYS (SEC-01)", () => {
  it("defines exactly the three opaque reference keys", () => {
    expect(Object.keys(AUTH_STORAGE_KEYS).sort()).toEqual([
      "resetRef",
      "resetToken",
      "signupDraftRef",
    ]);
    expect(AUTH_STORAGE_KEYS.signupDraftRef).toBe("signup_draft_ref");
    expect(AUTH_STORAGE_KEYS.resetRef).toBe("reset_ref");
    expect(AUTH_STORAGE_KEYS.resetToken).toBe("reset_token");
  });

  it("maps every key to a string value", () => {
    for (const value of Object.values(AUTH_STORAGE_KEYS)) {
      expect(typeof value).toBe("string");
    }
  });

  it("never exposes sensitive-data keys", () => {
    const values = Object.values(AUTH_STORAGE_KEYS) as string[];
    for (const suspicious of ["signup_data", "signup_otp_token", "reset_otp"]) {
      expect(values).not.toContain(suspicious);
    }
  });
});

describe("purgeLegacyAuthStorage (SEC-01)", () => {
  it("removes legacy sensitive keys but leaves other keys intact", () => {
    LEGACY_KEYS.forEach((key) => sessionStorage.setItem(key, "leaked-secret"));
    sessionStorage.setItem("unrelated", "keep");

    purgeLegacyAuthStorage();

    for (const key of LEGACY_KEYS) {
      expect(sessionStorage.getItem(key)).toBeNull();
    }
    expect(sessionStorage.getItem("unrelated")).toBe("keep");
  });
});

describe("clearAuthFlowStorage (SEC-01)", () => {
  it("removes legacy keys and every auth-flow key, leaving unrelated keys intact", () => {
    LEGACY_KEYS.forEach((key) => sessionStorage.setItem(key, "leaked-secret"));
    Object.values(AUTH_STORAGE_KEYS).forEach((key) =>
      sessionStorage.setItem(key, "opaque-ref")
    );
    sessionStorage.setItem("unrelated", "keep");

    clearAuthFlowStorage();

    for (const key of LEGACY_KEYS) {
      expect(sessionStorage.getItem(key)).toBeNull();
    }
    for (const key of Object.values(AUTH_STORAGE_KEYS)) {
      expect(sessionStorage.getItem(key)).toBeNull();
    }
    expect(sessionStorage.getItem("unrelated")).toBe("keep");
  });
});
