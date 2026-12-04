
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/prisma";
import {
  verifySession,
  verifySessionVersion,
} from "@/lib/auth";
import { Temporal } from "temporal-polyfill";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("claudeinvest_session")?.value;

    if (!token) {
      return NextResponse.json(
        { warning: null },
        { status: 401 }
      );
    }

    const userId = await verifySession(token);
    const sessionVersion = await verifySessionVersion(token);

    if (!userId || sessionVersion === null) {
      return NextResponse.json(
        { warning: null },
        { status: 401 }
      );
    }

    const user = await db.orm.public.User
      .where((item) => item.id.eq(userId))
      .first();

    if (
      !user ||
      String(user.status) !== "ACTIVE" ||
      Number(user.sessionVersion ?? 0) !== sessionVersion
    ) {
      return NextResponse.json(
        { warning: null },
        { status: 403 }
      );
    }

    const appeals = await db.orm.public.AccountAppeal.all();

    const appeal = appeals.find(
      (item) =>
        item.userId === userId &&
        String(item.status) === "APPROVED" &&
        Boolean(item.adminNote?.trim()) &&
        !item.warningShownAt
    );

    if (!appeal) {
      return NextResponse.json({
        warning: null,
      });
    }

    // Mark warning as shown before returning it.
    await db.orm.public.AccountAppeal
      .where((item) => item.id.eq(appeal.id))
      .update({
        warningShownAt: Temporal.Now.plainDateTimeISO(),
      } as any);

    return NextResponse.json({
      warning: appeal.adminNote,
    });
  } catch (error) {
    console.error("APPEAL_WARNING_GET_ERROR:", error);

    return NextResponse.json(
      { error: "Unable to load account warning." },
      { status: 500 }
    );
  }
}
