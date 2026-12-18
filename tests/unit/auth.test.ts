import { describe, expect, it } from "vitest";
import {
  buildGoogleAuthUrl,
  createSignedSessionToken,
  parseSessionCookie,
  verifySignedSessionToken,
} from "@/lib/auth";

describe("auth session tokens", () => {
  const secret = Buffer.from("0123456789abcdef0123456789abcdef");

  it("signs and verifies a session token with expiration", () => {
    const token = createSignedSessionToken(
      {
        userId: "usr_google_123",
        email: "akila@example.com",
        name: "Akila",
        provider: "google",
      },
      secret,
      60_000,
    );

    const verified = verifySignedSessionToken(token, secret);
    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe("usr_google_123");
    expect(verified?.email).toBe("akila@example.com");
  });

  it("rejects tampered or expired session tokens (fail-closed)", () => {
    const token = createSignedSessionToken(
      {
        userId: "usr_1",
        email: "test@example.com",
        name: "Test",
        provider: "google-studio",
      },
      secret,
      60_000,
    );

    const tampered = `${token.slice(0, -2)}zz`;
    expect(verifySignedSessionToken(tampered, secret)).toBeNull();

    const expired = createSignedSessionToken(
      {
        userId: "usr_1",
        email: "test@example.com",
        name: "Test",
        provider: "google",
      },
      secret,
      -1000,
    );
    expect(verifySignedSessionToken(expired, secret)).toBeNull();
  });

  it("parses Cookie header safely and extracts named cookie", () => {
    const val = parseSessionCookie(
      "other=123; sf_session=abc.def; theme=light",
      "sf_session",
    );
    expect(val).toBe("abc.def");
    expect(parseSessionCookie(undefined, "sf_session")).toBeNull();
  });

  it("builds a valid Google OAuth 2.0 PKCE authorization URL", () => {
    const url = buildGoogleAuthUrl({
      clientId: "cid-123.apps.googleusercontent.com",
      redirectUri: "http://127.0.0.1:3100/api/auth/google/callback",
      state: "state_xyz",
      codeChallenge: "challenge_abc",
    });
    const parsed = new URL(url);
    expect(parsed.origin).toBe("https://accounts.google.com");
    expect(parsed.searchParams.get("client_id")).toBe(
      "cid-123.apps.googleusercontent.com",
    );
    expect(parsed.searchParams.get("code_challenge_method")).toBe("S256");
    expect(parsed.searchParams.get("state")).toBe("state_xyz");
  });
});
