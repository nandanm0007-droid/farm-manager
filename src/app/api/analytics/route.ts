import { NextResponse } from "next/server";
import { db } from "@/db";
import { workers, attendance, wagePayments, loans, loanRepayments } from "@/db/schema";
import { eq, and, gte, lte, inArray } from "drizzle-orm";
import { getSession, unauthorized } from "@/lib/auth";

const toNumber = (v: string | number | null | undefined): number => {
  if (v === null || v === undefined) return 0;
  return typeof v === "string" ? parseFloat(v) : v;
};

export async function GET(req: Request) {
  const session = getSession(req);
  if (!session) return unauthorized();

  try {
    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const allWorkers = await db
      .select()
      .from(workers)
      .where(eq(workers.userId, session.userId))
      .orderBy(workers.name);
    const totalWorkers = allWorkers.length;
    const maleWorkers = allWorkers.filter((worker) => worker.gender === "male").length;
    const femaleWorkers = allWorkers.filter((worker) => worker.gender === "female").length;

    const workerIds = allWorkers.map((worker) => worker.id);

    const attendanceConditions = workerIds.length > 0 ? [inArray(attendance.workerId, workerIds)] : [];
    if (startDate) attendanceConditions.push(gte(attendance.date, startDate));
    if (endDate) attendanceConditions.push(lte(attendance.date, endDate));

    const attendanceRecords = workerIds.length > 0
      ? await db
          .select({
            workerId: attendance.workerId,
            status: attendance.status,
            hoursWorked: attendance.hoursWorked,
            foodProvided: attendance.foodProvided,
          })
          .from(attendance)
          .where(attendanceConditions.length > 0 ? and(...attendanceConditions) : undefined)
      : [];

    const attendanceByWorker = new Map<number, typeof attendanceRecords>();
    for (const record of attendanceRecords) {
      const existing = attendanceByWorker.get(record.workerId) ?? [];
      existing.push(record);
      attendanceByWorker.set(record.workerId, existing);
    }

    const paymentConditions = workerIds.length > 0 ? [inArray(wagePayments.workerId, workerIds)] : [];
    if (startDate) paymentConditions.push(gte(wagePayments.paymentDate, startDate));
    if (endDate) paymentConditions.push(lte(wagePayments.paymentDate, endDate));

    const paymentRecords = workerIds.length > 0
      ? await db
          .select({ workerId: wagePayments.workerId, amount: wagePayments.amount })
          .from(wagePayments)
          .where(paymentConditions.length > 0 ? and(...paymentConditions) : undefined)
      : [];

    const paymentsByWorker = new Map<number, number[]>();
    for (const payment of paymentRecords) {
      const existing = paymentsByWorker.get(payment.workerId) ?? [];
      existing.push(toNumber(payment.amount));
      paymentsByWorker.set(payment.workerId, existing);
    }

    const activeLoans = workerIds.length > 0
      ? await db
          .select({
            id: loans.id,
            workerId: loans.workerId,
            amount: loans.amount,
            interestRate: loans.interestRate,
            interestType: loans.interestType,
            dateIssued: loans.dateIssued,
          })
          .from(loans)
          .where(and(inArray(loans.workerId, workerIds), eq(loans.status, "active")))
      : [];

    const loanIds = activeLoans.map((loan) => loan.id);
    const repaymentRecords = loanIds.length > 0
      ? await db
          .select({ loanId: loanRepayments.loanId, amount: loanRepayments.amount })
          .from(loanRepayments)
          .where(inArray(loanRepayments.loanId, loanIds))
      : [];

    const repaymentsByLoan = new Map<number, number>();
    for (const repayment of repaymentRecords) {
      repaymentsByLoan.set(repayment.loanId, (repaymentsByLoan.get(repayment.loanId) ?? 0) + toNumber(repayment.amount));
    }

    const loansByWorker = new Map<number, typeof activeLoans>();
    for (const loan of activeLoans) {
      const existing = loansByWorker.get(loan.workerId) ?? [];
      existing.push(loan);
      loansByWorker.set(loan.workerId, existing);
    }

    const workerStats = allWorkers.map((worker) => {
      const wageRate = toNumber(worker.wageRate);
      const hourlyRate = wageRate / 8;
      const attRecords = attendanceByWorker.get(worker.id) ?? [];
      const presentRecords = attRecords.filter((record) => record.status === "present");
      const presentDays = presentRecords.length;

      let totalHoursWorked = 0;
      let foodDays = 0;
      let noFoodDays = 0;
      let hoursWithFood = 0;
      let hoursNoFood = 0;

      for (const record of presentRecords) {
        const hours = record.hoursWorked !== null && record.hoursWorked !== undefined
          ? toNumber(record.hoursWorked)
          : 8;
        totalHoursWorked += hours;

        if (record.foodProvided) {
          foodDays += 1;
          hoursWithFood += hours;
        } else {
          noFoodDays += 1;
          hoursNoFood += hours;
        }
      }

      const wageFromFoodHours = hoursWithFood * hourlyRate;
      const wageFromNoFoodHours = hoursNoFood * hourlyRate;
      const noFoodBonus = noFoodDays * 50;
      const totalWage = wageFromFoodHours + wageFromNoFoodHours + noFoodBonus;

      const totalPaid = (paymentsByWorker.get(worker.id) ?? []).reduce((sum, amount) => sum + amount, 0);

      const workerLoans = loansByWorker.get(worker.id) ?? [];
      let totalLoans = 0;
      let totalLoanInterest = 0;

      for (const loan of workerLoans) {
        const loanAmount = toNumber(loan.amount);
        totalLoans += loanAmount;

        if (loan.interestRate && loan.interestType) {
          const rate = toNumber(loan.interestRate) / 100;
          if (loan.interestType === "flat") {
            totalLoanInterest += loanAmount * rate;
          } else if (loan.interestType === "monthly") {
            const issueDate = new Date(loan.dateIssued);
            const now = new Date();
            const months = Math.max(
              1,
              (now.getFullYear() - issueDate.getFullYear()) * 12 +
                (now.getMonth() - issueDate.getMonth()) + 1
            );
            totalLoanInterest += loanAmount * rate * months;
          }
        }

        const repaid = repaymentsByLoan.get(loan.id) ?? 0;
        totalLoans -= repaid;
      }

      const wageBalance = totalWage - totalPaid;

      return {
        worker: {
          ...worker,
          wageRate,
        },
        presentDays,
        totalHoursWorked,
        foodDays,
        noFoodDays,
        totalWage,
        totalPaid,
        wageBalance,
        balance: wageBalance - totalLoans - totalLoanInterest,
        totalLoans,
        totalLoanInterest,
      };
    });

    const totalPresentDays = workerStats.reduce((sum, worker) => sum + worker.presentDays, 0);
    const totalHours = workerStats.reduce((sum, worker) => sum + worker.totalHoursWorked, 0);
    const totalWages = workerStats.reduce((sum, worker) => sum + worker.totalWage, 0);
    const totalPaidAll = workerStats.reduce((sum, worker) => sum + worker.totalPaid, 0);
    const totalFoodAll = workerStats.reduce((sum, worker) => sum + worker.foodDays, 0);
    const totalNoFoodAll = workerStats.reduce((sum, worker) => sum + worker.noFoodDays, 0);
    const totalLoansAll = workerStats.reduce((sum, worker) => sum + worker.totalLoans, 0);
    const totalLoanInterestAll = workerStats.reduce((sum, worker) => sum + worker.totalLoanInterest, 0);

    return NextResponse.json({
      totalWorkers,
      maleWorkers,
      femaleWorkers,
      totalPresentDays,
      totalHours,
      totalWages,
      totalPaidAll,
      totalBalance: totalWages - totalPaidAll,
      totalFoodAll,
      totalNoFoodAll,
      totalLoansAll,
      totalLoanInterestAll,
      workerStats,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Analytics error:", err);

    let userMessage = message;
    if (message.includes("DATABASE_URL") || message.includes("connection") || message.includes("ECONNREFUSED")) {
      userMessage = `Database connection failed. Please check: 1) Your .env file has DATABASE_URL set, 2) The database is running, 3) You ran 'npx drizzle-kit push'. Original error: ${message}`;
    } else if (message.includes("does not exist") || message.includes("relation")) {
      userMessage = `Database tables missing. Run 'npx drizzle-kit push' to create them. Original error: ${message}`;
    }

    return NextResponse.json(
      { error: userMessage },
      { status: 500 }
    );
  }
}
