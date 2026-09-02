import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { wagePayments, workers } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSession, unauthorized } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const { searchParams } = new URL(req.url);
  const workerId = searchParams.get("workerId");

  if (workerId) {
    const records = await db
      .select({
        id: wagePayments.id,
        workerId: wagePayments.workerId,
        amount: wagePayments.amount,
        paymentDate: wagePayments.paymentDate,
        periodStart: wagePayments.periodStart,
        periodEnd: wagePayments.periodEnd,
        notes: wagePayments.notes,
        workerName: workers.name,
      })
      .from(wagePayments)
      .innerJoin(workers, eq(wagePayments.workerId, workers.id))
      .where(and(eq(wagePayments.userId, session.userId), eq(wagePayments.workerId, parseInt(workerId))))
      .orderBy(wagePayments.paymentDate);
    return NextResponse.json(
      records.map((r) => ({ ...r, amount: typeof r.amount === "string" ? parseFloat(r.amount) : r.amount }))
    );
  }

  const records = await db
    .select({
      id: wagePayments.id,
      workerId: wagePayments.workerId,
      amount: wagePayments.amount,
      paymentDate: wagePayments.paymentDate,
      periodStart: wagePayments.periodStart,
      periodEnd: wagePayments.periodEnd,
      notes: wagePayments.notes,
      workerName: workers.name,
    })
    .from(wagePayments)
    .innerJoin(workers, eq(wagePayments.workerId, workers.id))
    .where(eq(wagePayments.userId, session.userId))
    .orderBy(wagePayments.paymentDate);

  return NextResponse.json(
    records.map((r) => ({ ...r, amount: typeof r.amount === "string" ? parseFloat(r.amount) : r.amount }))
  );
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

  const newPayment = await db
    .insert(wagePayments)
    .values({
      userId: session.userId,
      workerId: body.workerId,
      amount: String(body.amount),
      paymentDate: body.paymentDate,
      periodStart: body.periodStart,
      periodEnd: body.periodEnd,
      notes: body.notes || null,
    })
    .returning();
  return NextResponse.json(newPayment[0], { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  const deleted = await db
    .delete(wagePayments)
    .where(and(eq(wagePayments.id, parseInt(id)), eq(wagePayments.userId, session.userId)))
    .returning({ id: wagePayments.id });
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}

