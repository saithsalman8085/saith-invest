
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/prisma";
import { verifySession, verifySessionVersion } from "@/lib/auth";

export async function GET() {
  try {
        const cookieStore = await cookies();
    const token = cookieStore.get("claudeinvest_session")?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      );
    }

    const userId = await verifySession(token);
    const tokenVersion = await verifySessionVersion(token);

    if (!userId || tokenVersion === null) {
      const response = NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      );
      response.cookies.delete("claudeinvest_session");
      return response;
    }

    const user = await db.orm.public.User
      .where((user) => user.id.eq(userId))
      .first();

    if (!user) {
      const response = NextResponse.json(
        { error: "User not found." },
        { status: 404 }
      );
      response.cookies.delete("claudeinvest_session");
      return response;
    }

    if (String(user.status) === "SUSPENDED") {
      const response = NextResponse.json(
        {
          error: "Your account has been suspended. Please contact support.",
          code: "ACCOUNT_SUSPENDED",
        },
        { status: 403 }
      );
      response.cookies.delete("claudeinvest_session");
      return response;
    }

    if (String(user.status) !== "ACTIVE") {
      const response = NextResponse.json(
        {
          error: "Your account access has been blocked.",
          code: "ACCOUNT_BLOCKED",
        },
        { status: 403 }
      );
      response.cookies.delete("claudeinvest_session");
      return response;
    }

    if (Number(user.sessionVersion ?? 0) !== tokenVersion) {
      const response = NextResponse.json(
        { error: "Your session has expired. Please login again." },
        { status: 401 }
      );
      response.cookies.delete("claudeinvest_session");
      return response;
    }

    const transactions = await db.orm.public.Transaction
      .where((transaction) => transaction.userId.eq(userId))
      .all();

    let balance = 0;
    let totalWithdraw = 0;
    let totalEarnings = 0;

    const creditTypes = [
      "DEPOSIT",
      "DAILY_EARNING",
      "REFERRAL_COMMISSION",
      "ACTIVE_USER_REWARD",
      "ADMIN_ADJUSTMENT",
    ];

   const debitTypes = [
  "INVESTMENT",
  "WITHDRAWAL",
  "WITHDRAWAL_FEE",
];

    for (const transaction of transactions) {
      if (transaction.status !== "COMPLETED") {
        continue;
      }

      const amount = Number(transaction.amountUSD);

      if (transaction.type === "WITHDRAWAL") {
        totalWithdraw += amount;
      }

      if (creditTypes.includes(transaction.type)) {
        balance += amount;
      }

      if (debitTypes.includes(transaction.type)) {
        balance -= amount;
      }

      if (
        transaction.type === "DAILY_EARNING" ||
        transaction.type === "REFERRAL_COMMISSION" ||
        transaction.type === "ACTIVE_USER_REWARD"
      ) {
        totalEarnings += amount;
      }
    }

    const investments = await db.orm.public.Investment
      .where((investment) => investment.userId.eq(userId))
      .all();

    const earningCollections =
      await db.orm.public.EarningCollection
        .where((item) => item.userId.eq(userId))
        .all();

    const collectionCounts = new Map<string, number>();

    for (const collection of earningCollections) {
      const id = String(collection.investmentId);

      collectionCounts.set(
        id,
        (collectionCounts.get(id) || 0) + 1
      );
    }

    const activeInvestments = investments
      .filter((investment) => investment.status === "ACTIVE")
      .sort(
        (a, b) =>
          new Date(String(a.startedAt)).getTime() -
          new Date(String(b.startedAt)).getTime()
      );

    const totalInvested = investments
      .filter(
        (investment) => investment.status !== "CANCELLED"
      )
      .reduce(
        (total, investment) =>
          total + Number(investment.amount),
        0
      );

    const referrals = await db.orm.public.User
      .where((referral) => referral.referredById.eq(userId))
      .all();

    const recentTransactions = [...transactions]
      .sort(
        (a, b) =>
          new Date(String(b.createdAt)).getTime() -
          new Date(String(a.createdAt)).getTime()
      )
      .slice(0, 5);

    return NextResponse.json({
      success: true,

      user: {
        fullName: user.fullName,
        referralCode: user.referralCode,
        premiumBadge: user.premiumBadge,
      },

      stats: {
        balance: Number(balance.toFixed(2)),
        totalInvested: Number(totalInvested.toFixed(2)),
        totalEarnings: Number(totalEarnings.toFixed(2)),
        totalWithdraw: Number(totalWithdraw.toFixed(2)),
      },

      activeInvestments: activeInvestments.map(
        (investment) => {
          const durationDays = Number(investment.durationDays);

          const collectedDays =
            collectionCounts.get(String(investment.id)) || 0;

          return {
            id: investment.id,
            amount: Number(investment.amount),
            durationDays,
            collectedDays,
            remainingDays: Math.max(
              0,
              durationDays - collectedDays
            ),
            dailyReturn: Number(
              Number(investment.dailyReturn).toFixed(2)
            ),
            startedAt: new Date(
              String(investment.startedAt)
            ).toISOString(),
            endsAt: new Date(
              String(investment.endsAt)
            ).toISOString(),
            nextCollectionAt:
              investment.nextCollectionAt
                ? new Date(
                    `${String(investment.nextCollectionAt)}+05:00`
                  ).toISOString()
                : null,
            status: investment.status,
          };
        }
      ),

      transactions: recentTransactions.map(
        (transaction) => ({
          id: transaction.id,
          type: transaction.type,
          status: transaction.status,
          amountUSD: Number(transaction.amountUSD),
          createdAt: new Date(
            String(transaction.createdAt)
          ).toISOString(),
        })
      ),
    });
  } catch (error) {
    console.error("DASHBOARD_GET_ERROR:", error);

    return NextResponse.json(
      { error: "Unable to load dashboard." },
      { status: 500 }
    );
  }
}
