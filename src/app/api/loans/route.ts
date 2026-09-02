import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { loans, loanRepayments, workers } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { getSession, unauthorized } from "@/lib/auth";

const toNumber = (v: string | number | null | undefined): number => {
  if (v === null || v === undefined) return 0;
  return typeof v === "string" ? parseFloat(v) : v;
};

export async function GET(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const { searchParams } = new URL(req.url);
  const workerId = searchParams.get("workerId");
  const status = searchParams.get("status");

  const conditions = [eq(loans.userId, session.userId)];
  if (workerId) conditions.push(eq(loans.workerId, parseInt(workerId)));
  if (status) conditions.push(eq(loans.status, status));

  const records = await db
    .select({
      id: loans.id,
      workerId: loans.workerId,
      amount: loans.amount,
      interestRate: loans.interestRate,
      interestType: loans.interestType,
      dateIssued: loans.dateIssued,
      dueDate: loans.dueDate,
      status: loans.status,
      notes: loans.notes,
      workerName: workers.name,
    })
    .from(loans)
    .innerJoin(workers, eq(loans.workerId, workers.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(loans.dateIssued));

  // For each loan, get repayments
  const enriched = await Promise.all(
    records.map(async (loan) => {
      const repayments = await db
        .select({
          id: loanRepayments.id,
          amount: loanRepayments.amount,
          repaymentDate: loanRepayments.repaymentDate,
          notes: loanRepayments.notes,
        })
        .from(loanRepayments)
        .where(eq(loanRepayments.loanId, loan.id))
        .orderBy(loanRepayments.repaymentDate);

      const totalRepaid = repayments.reduce((s, r) => s + toNumber(r.amount), 0);
      const principal = toNumber(loan.amount);
      const rate = loan.interestRate ? toNumber(loan.interestRate) : 0;
      const interestType = loan.interestType;

      let interest = 0;
      if (rate > 0 && interestType) {
        if (interestType === "flat") {
          interest = principal * (rate / 100);
        } else if (interestType === "monthly") {
          const issueDate = new Date(loan.dateIssued);
          const now = new Date();
          const months = Math.max(
            1,
            (now.getFullYear() - issueDate.getFullYear()) * 12 +
              (now.getMonth() - issueDate.getMonth()) + 1
          );
          interest = principal * (rate / 100) * months;
        }
      }

      const totalDue = principal + interest;
      const outstanding = totalDue - totalRepaid;

      return {
        ...loan,
        amount: principal,
        interestRate: rate,
        repayments: repayments.map((r) => ({ ...r, amount: toNumber(r.amount) })),
        totalRepaid,
        interest,
        totalDue,
        outstanding,
      };
    })
  );

  return NextResponse.json(enriched);
}

export async function POST(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const body = await req.json();

  // Verify the worker belongs to this user
  const workerRows = await db
    .select({ id: workers.id })
    .from(workers)
    .where(and(eq(workers.id, body.workerId), eq(workers.userId, session.userId)));
  if (workerRows.length === 0) {
    return NextResponse.json({ error: "Worker not found" }, { status: 404 });
  }

  const newLoan = await db
    .insert(loans)
    .values({
      userId: session.userId,
      workerId: body.workerId,
      amount: String(body.amount),
      interestRate: body.interestRate !== undefined && body.interestRate !== "" ? String(body.interestRate) : null,
      interestType: body.interestType || null,
      dateIssued: body.dateIssued,
      dueDate: body.dueDate || null,
      status: "active",
      notes: body.notes || null,
    })
    .returning();
  return NextResponse.json(newLoan[0], { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const body = await req.json();
  const updated = await db
    .update(loans)
    .set({ status: body.status })
    .where(and(eq(loans.id, body.id), eq(loans.userId, session.userId)))
    .returning();
  if (updated.length === 0) {
    return NextResponse.json({ error: "Loan not found" }, { status: 404 });
  }
  return NextResponse.json(updated[0]);
}

export async function DELETE(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  // Verify ownership
  const loanRows = await db
    .select({ id: loans.id })
    .from(loans)
    .where(and(eq(loans.id, parseInt(id)), eq(loans.userId, session.userId)));
  if (loanRows.length === 0) {
    return NextResponse.json({ error: "Loan not found" }, { status: 404 });
  }

  // Delete repayments first
  await db.delete(loanRepayments).where(eq(loanRepayments.loanId, parseInt(id)));
  await db.delete(loans).where(eq(loans.id, parseInt(id)));
  return NextResponse.json({ success: true });
}
