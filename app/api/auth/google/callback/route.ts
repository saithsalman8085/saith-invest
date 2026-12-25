
import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual, randomBytes } from "crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import postgres from "postgres";
import { db } from "@/lib/prisma";
import { createSession } from "@/lib/auth";

export const runtime = "nodejs";

const GOOGLE_KEYS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs")
);

const COOKIE_NAMES = [
  "google_oauth_state",
  "google_oauth_nonce",
  "google_oauth_verifier",
  "google_oauth_mode",
  "google_oauth_referral",
];

function safeEqual(a: string, b: string) {
  const first = Buffer.from(a);
  const second = Buffer.from(b);

  return (
    first.length === second.length &&
    timingSafeEqual(first, second)
  );
}

function redirectToLogin(request: NextRequest, error: string) {
  const url = new URL("/login", request.url);
  url.searchParams.set("google", error);

  const response = NextResponse.redirect(url);

  for (const name of COOKIE_NAMES) {
    response.cookies.set(name, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }

  return response;
}

export async function GET(request: NextRequest) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;
    const databaseUrl = process.env.DATABASE_URL;

    if (!clientId || !clientSecret || !redirectUri || !databaseUrl) {
      return redirectToLogin(request, "configuration");
    }

    const code = request.nextUrl.searchParams.get("code");
    const returnedState = request.nextUrl.searchParams.get("state");

    const savedState = request.cookies.get("google_oauth_state")?.value;
    const nonce = request.cookies.get("google_oauth_nonce")?.value;
    const verifier = request.cookies.get("google_oauth_verifier")?.value;
    const mode = request.cookies.get("google_oauth_mode")?.value;
    const referralCode =
      request.cookies.get("google_oauth_referral")?.value || "";

    if (
      !code ||
      !returnedState ||
      !savedState ||
      !nonce ||
      !verifier ||
      !mode ||
      !safeEqual(returnedState, savedState) ||
      (mode !== "login" && mode !== "register")
    ) {
      return redirectToLogin(request, "invalid_request");
    }

    const tokenResponse = await fetch(
      "https://oauth2.googleapis.com/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
          code_verifier: verifier,
        }),
        cache: "no-store",
      }
    );

    if (!tokenResponse.ok) {
      return redirectToLogin(request, "token_failed");
    }

    const tokens = await tokenResponse.json();

    if (!tokens.id_token) {
      return redirectToLogin(request, "token_missing");
    }

    const { payload } = await jwtVerify(tokens.id_token, GOOGLE_KEYS, {
      issuer: [
        "https://accounts.google.com",
        "accounts.google.com",
      ],
      audience: clientId,
    });

    if (
      payload.nonce !== nonce ||
      payload.email_verified !== true ||
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string"
    ) {
      return redirectToLogin(request, "verification_failed");
    }

    const googleSub = payload.sub;
    const email = payload.email.trim().toLowerCase();
    const fullName = payload.name.trim().slice(0, 50);

    if (!email || fullName.length < 2) {
      return redirectToLogin(request, "invalid_profile");
    }

    let user = await db.orm.public.User
      .where((u) => u.googleSub.eq(googleSub))
      .first();

    if (user && String(user.email || "").toLowerCase() !== email) {
      return redirectToLogin(request, "account_mismatch");
    }

    if (!user) {
      user = await db.orm.public.User
        .where((u) => u.email.eq(email))
        .first();
    }

    if (!user && mode === "login") {
      return redirectToLogin(request, "not_registered");
    }

    // New Google registration: reuse the existing registration API
    // so referral and welcome-bonus logic remains intact.
    if (!user && mode === "register") {
      const randomPassword =
        "Gg" + randomBytes(32).toString("base64url") + "!9";

      const registrationResponse = await fetch(
        new URL("/api/auth/register", request.url),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fullName,
            contact: email,
            password: randomPassword,
            referralCode,
          }),
          cache: "no-store",
        }
      );

      if (!registrationResponse.ok) {
        return redirectToLogin(request, "registration_failed");
      }

      user = await db.orm.public.User
        .where((u) => u.email.eq(email))
        .first();

      if (!user) {
        return redirectToLogin(request, "registration_failed");
      }
    }

    if (!user) {
      return redirectToLogin(request, "account_not_found");
    }

    if (String(user.status) === "BLOCKED") {
      return redirectToLogin(request, "blocked");
    }

    // Attach the verified Google identity to this account.
    // The database unique constraint prevents duplicate Google accounts.
    const sql = postgres(databaseUrl, { max: 1 });

    try {
      const updated = await sql`
        UPDATE "public"."User"
        SET "googleSub" = ${googleSub}
        WHERE "id" = ${user.id}
          AND ("googleSub" IS NULL OR "googleSub" = ${googleSub})
        RETURNING "id"
      `;

      if (updated.length !== 1) {
        return redirectToLogin(request, "account_mismatch");
      }
    } finally {
      await sql.end({ timeout: 5 });
    }

    const sessionToken = await createSession(
      user.id,
      Number(user.sessionVersion ?? 0)
    );

    const isSuspended = String(user.status) === "SUSPENDED";

    const destination = isSuspended ? "/login?google=suspended" : "/dashboard";
    const response = NextResponse.redirect(
      new URL(destination, request.url)
    );

    response.cookies.set("claudeinvest_session", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    for (const name of COOKIE_NAMES) {
      response.cookies.set(name, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }

    return response;
  } catch (error) {
    console.error("GOOGLE_OAUTH_CALLBACK_ERROR:", error);
    return redirectToLogin(request, "failed");
  }
}
