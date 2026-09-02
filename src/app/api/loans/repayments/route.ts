import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { loanRepayments, loans } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSession, unauthorized } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const body = await req.json();

  // Verify the loan belongs to this user
  const loanRows = await db
    .select({ id: loans.id })
    .from(loans)
    .where(and(eq(loans.id, body.loanId), eq(loans.userId, session.userId)));
  if (loanRows.length === 0) {
    return NextResponse.json({ error: "Loan not found" }, { status: 404 });
  }

  const newRepayment = await db
    .insert(loanRepayments)
    .values({
      loanId: body.loanId,
      amount: String(body.amount),
      repaymentDate: body.repaymentDate,
      notes: body.notes || null,
    })
    .returning();

  // Check if loan is fully paid, then mark as settled
  const allRepayments = await db
    .select({ amount: loanRepayments.amount })
    .from(loanRepayments)
    .where(eq(loanRepayments.loanId, body.loanId));

  const totalRepaid = allRepayments.reduce((s, r) => s + parseFloat(r.amount), 0);

  // Get loan to check total due
  const loan = await db.select().from(loans).where(eq(loans.id, body.loanId));
  if (loan.length > 0) {
    const l = loan[0];
    const principal = parseFloat(l.amount);
    let interest = 0;
    if (l.interestRate && l.interestType) {
      const rate = parseFloat(l.interestRate) / 100;
      if (l.interestType === "flat") {
        interest = principal * rate;
      } else if (l.interestType === "monthly") {
        const issueDate = new Date(l.dateIssued);
        const now = new Date();
        const months = Math.max(
          1,
          (now.getFullYear() - issueDate.getFullYear()) * 12 +
            (now.getMonth() - issueDate.getMonth()) + 1
        );
        interest = principal * rate * months;
      }
    }
    const totalDue = principal + interest;
    if (totalRepaid >= totalDue) {
      await db.update(loans).set({ status: "settled" }).where(eq(loans.id, body.loanId));
    }
  }

  return NextResponse.json(newRepayment[0], { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  // Verify the repayment's loan belongs to this user
  const repaymentRows = await db
    .select({ loanId: loanRepayments.loanId })
    .from(loanRepayments)
    .innerJoin(loans, eq(loanRepayments.loanId, loans.id))
    .where(and(eq(loanRepayments.id, parseInt(id)), eq(loans.userId, session.userId)));
  if (repaymentRows.length === 0) {
    return NextResponse.json({ error: "Repayment not found" }, { status: 404 });
  }

  await db.delete(loanRepayments).where(eq(loanRepayments.id, parseInt(id)));
  return NextResponse.json({ success: true });
}
