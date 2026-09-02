import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { workers } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSession, unauthorized } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const allWorkers = await db
    .select()
    .from(workers)
    .where(eq(workers.userId, session.userId))
    .orderBy(workers.createdAt);
  // Return with wageRate as number
  return NextResponse.json(
    allWorkers.map((w) => ({
      ...w,
      wageRate: typeof w.wageRate === "string" ? parseFloat(w.wageRate) : w.wageRate,
    }))
  );
}

export async function POST(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const body = await req.json();
  const newWorker = await db
    .insert(workers)
    .values({
      userId: session.userId,
      name: body.name,
      gender: body.gender,
      phone: body.phone || null,
      wageRate: String(body.wageRate),
      joinedDate: body.joinedDate,
    })
    .returning();
  const w = newWorker[0];
  return NextResponse.json(
    { ...w, wageRate: typeof w.wageRate === "string" ? parseFloat(w.wageRate) : w.wageRate },
    { status: 201 }
  );
}

export async function PUT(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const body = await req.json();
  const updated = await db
    .update(workers)
    .set({
      name: body.name,
      gender: body.gender,
      phone: body.phone || null,
      wageRate: String(body.wageRate),
      joinedDate: body.joinedDate,
    })
    .where(and(eq(workers.id, body.id), eq(workers.userId, session.userId)))
    .returning();
  if (updated.length === 0) {
    return NextResponse.json({ error: "Worker not found" }, { status: 404 });
  }
  const w = updated[0];
  return NextResponse.json({
    ...w,
    wageRate: typeof w.wageRate === "string" ? parseFloat(w.wageRate) : w.wageRate,
  });
}

export async function DELETE(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  const deleted = await db
    .delete(workers)
    .where(and(eq(workers.id, parseInt(id)), eq(workers.userId, session.userId)))
    .returning({ id: workers.id });
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Worker not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}

