import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { attendance, workers } from "@/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";
import { getSession, unauthorized } from "@/lib/auth";

async function workerBelongsToUser(workerId: number, userId: number): Promise<boolean> {
  const rows = await db
    .select({ id: workers.id })
    .from(workers)
    .where(and(eq(workers.id, workerId), eq(workers.userId, userId)));
  return rows.length > 0;
}

export async function GET(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const workerId = searchParams.get("workerId");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  const conditions = [eq(workers.userId, session.userId)];
  if (date) conditions.push(eq(attendance.date, date));
  if (workerId) conditions.push(eq(attendance.workerId, parseInt(workerId)));
  if (startDate) conditions.push(gte(attendance.date, startDate));
  if (endDate) conditions.push(lte(attendance.date, endDate));

  const records = await db
    .select({
      id: attendance.id,
      workerId: attendance.workerId,
      date: attendance.date,
      status: attendance.status,
      hoursWorked: attendance.hoursWorked,
      foodProvided: attendance.foodProvided,
      workerName: workers.name,
      workerGender: workers.gender,
      wageRate: workers.wageRate,
    })
    .from(attendance)
    .innerJoin(workers, eq(attendance.workerId, workers.id))
    .where(and(...conditions))
    .orderBy(attendance.date, workers.name);

  return NextResponse.json(
    records.map((r) => ({
      ...r,
      wageRate: typeof r.wageRate === "string" ? parseFloat(r.wageRate) : r.wageRate,
      hoursWorked: r.hoursWorked !== null ? parseFloat(r.hoursWorked) : null,
    }))
  );
}

export async function POST(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const body = await req.json();
  if (!(await workerBelongsToUser(body.workerId, session.userId))) {
    return NextResponse.json({ error: "Worker not found" }, { status: 404 });
  }

  const existing = await db
    .select()
    .from(attendance)
    .where(and(eq(attendance.workerId, body.workerId), eq(attendance.date, body.date)));

  // Status is derived from hoursWorked
  const hours = body.hoursWorked !== undefined && body.hoursWorked !== null && body.hoursWorked !== ""
    ? parseFloat(body.hoursWorked)
    : null;
  const status = hours && hours > 0 ? "present" : "absent";

  if (existing.length > 0) {
    const updated = await db
      .update(attendance)
      .set({
        status,
        hoursWorked: hours !== null ? String(hours) : null,
        foodProvided: body.foodProvided,
      })
      .where(eq(attendance.id, existing[0].id))
      .returning();
    return NextResponse.json(updated[0]);
  }

  const newAttendance = await db
    .insert(attendance)
    .values({
      workerId: body.workerId,
      date: body.date,
      status,
      hoursWorked: hours !== null ? String(hours) : null,
      foodProvided: body.foodProvided,
    })
    .returning();
  return NextResponse.json(newAttendance[0], { status: 201 });
}

export async function PUT(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const body = await req.json();
  const existingRows = await db
    .select({ workerId: attendance.workerId })
    .from(attendance)
    .where(eq(attendance.id, body.id));
  if (existingRows.length === 0 || !(await workerBelongsToUser(existingRows[0].workerId, session.userId))) {
    return NextResponse.json({ error: "Attendance record not found" }, { status: 404 });
  }

  const hours = body.hoursWorked !== undefined && body.hoursWorked !== null && body.hoursWorked !== ""
    ? parseFloat(body.hoursWorked)
    : null;
  const status = hours && hours > 0 ? "present" : "absent";

  const updated = await db
    .update(attendance)
    .set({
      status,
      hoursWorked: hours !== null ? String(hours) : null,
      foodProvided: body.foodProvided,
    })
    .where(eq(attendance.id, body.id))
    .returning();
  return NextResponse.json(updated[0]);
}

export async function DELETE(req: NextRequest) {
  const session = getSession(req);
  if (!session) return unauthorized();

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  const existingRows = await db
    .select({ workerId: attendance.workerId })
    .from(attendance)
    .where(eq(attendance.id, parseInt(id)));
  if (existingRows.length === 0 || !(await workerBelongsToUser(existingRows[0].workerId, session.userId))) {
    return NextResponse.json({ error: "Attendance record not found" }, { status: 404 });
  }

  await db.delete(attendance).where(eq(attendance.id, parseInt(id)));
  return NextResponse.json({ success: true });
}

