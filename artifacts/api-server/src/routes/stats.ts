import { Router, type IRouter } from "express";
import { count, lte } from "drizzle-orm";
import { db, legalRequestsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/stats/dashboard", async (req, res): Promise<void> => {
  const rows = await db
    .select({
      status: legalRequestsTable.status,
      cnt: count(),
    })
    .from(legalRequestsTable)
    .groupBy(legalRequestsTable.status);

  const totals = { totalRequests: 0, newRequests: 0, inProgressRequests: 0, completedRequests: 0, overdueRequests: 0 };

  for (const row of rows) {
    totals.totalRequests += Number(row.cnt);
    if (row.status === "new") totals.newRequests = Number(row.cnt);
    if (row.status === "in_progress") totals.inProgressRequests = Number(row.cnt);
    if (row.status === "completed") totals.completedRequests = Number(row.cnt);
  }

  // Overdue = in_progress with control_date < today and not closed
  const today = new Date().toISOString().split("T")[0];
  const [overdueRow] = await db
    .select({ cnt: count() })
    .from(legalRequestsTable)
    .where(lte(legalRequestsTable.controlDate, today));
  totals.overdueRequests = Number(overdueRow?.cnt ?? 0);

  res.json(totals);
});

router.get("/stats/by-status", async (req, res): Promise<void> => {
  const rows = await db
    .select({
      status: legalRequestsTable.status,
      count: count(),
    })
    .from(legalRequestsTable)
    .groupBy(legalRequestsTable.status);

  res.json(rows.map(r => ({ status: r.status, count: Number(r.count) })));
});

export default router;
