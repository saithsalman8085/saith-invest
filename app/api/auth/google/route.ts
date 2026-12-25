
import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "crypto";

export async function GET(request: NextRequest) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      return NextResponse.json(
        { error: "Google OAuth configuration is missing." },
        { status: 500 }
      );
    }

    const mode = request.nextUrl.searchParams.get("mode");

    if (mode !== "login" && mode !== "register") {
      return NextResponse.json(
        { error: "Invalid Google authentication mode." },
        { status: 400 }
      );
    }

    const state = randomBytes(32).toString("hex");
    const nonce = randomBytes(32).toString("hex");
    const verifier = randomBytes(32).toString("base64url");

    const challenge = createHash("sha256")
      .update(verifier)
      .digest("base64url");

    const referralCode =
      request.nextUrl.searchParams.get("referralCode") || "";

    const googleUrl = new URL(
      "https://accounts.google.com/o/oauth2/v2/auth"
    );

    googleUrl.searchParams.set("client_id", clientId);
    googleUrl.searchParams.set("redirect_uri", redirectUri);
    googleUrl.searchParams.set("response_type", "code");
    googleUrl.searchParams.set("scope", "openid email profile");
    googleUrl.searchParams.set("state", state);
    googleUrl.searchParams.set("nonce", nonce);
    googleUrl.searchParams.set("code_challenge", challenge);
    googleUrl.searchParams.set("code_challenge_method", "S256");
    googleUrl.searchParams.set("prompt", "select_account");

    const response = NextResponse.redirect(googleUrl);

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: 600,
    };

    response.cookies.set("google_oauth_state", state, cookieOptions);
    response.cookies.set("google_oauth_nonce", nonce, cookieOptions);
    response.cookies.set("google_oauth_verifier", verifier, cookieOptions);
    response.cookies.set("google_oauth_mode", mode, cookieOptions);
    response.cookies.set(
      "google_oauth_referral",
      referralCode,
      cookieOptions
    );

    return response;
  } catch (error) {
    console.error("GOOGLE_OAUTH_START_ERROR:", error);

    return NextResponse.json(
      { error: "Unable to start Google authentication." },
      { status: 500 }
    );
  }
}
