import { Router, type IRouter } from "express";
import { eq, or, ilike, sql } from "drizzle-orm";
import { db, legalRequestsTable, usersTable, attachmentsTable } from "@workspace/db";
import {
  CreateRequestBody,
  UpdateRequestBody,
  GetRequestParams,
  UpdateRequestParams,
  AssignRequestParams,
  AssignRequestBody,
  CloseRequestParams,
  CloseRequestBody,
  DeleteRequestParams,
  ListRequestsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function buildRequestResponse(row: typeof legalRequestsTable.$inferSelect) {
  const [createdBy] = await db.select().from(usersTable).where(eq(usersTable.id, row.createdById));
  let assignedTo = null;
  if (row.assignedToId) {
    const [lawyer] = await db.select().from(usersTable).where(eq(usersTable.id, row.assignedToId));
    if (lawyer) assignedTo = { id: lawyer.id, name: lawyer.name, role: lawyer.role };
  }
  const attachments = await db.select().from(attachmentsTable).where(eq(attachmentsTable.requestId, row.id)).orderBy(attachmentsTable.createdAt);

  return {
    ...row,
    createdBy: createdBy ? { id: createdBy.id, name: createdBy.name, role: createdBy.role } : null,
    assignedTo,
    attachments,
  };
}

router.get("/requests", async (req, res): Promise<void> => {
  const params = ListRequestsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  let query = db.select().from(legalRequestsTable).orderBy(sql`${legalRequestsTable.createdAt} DESC`);

  const rows = await query;

  const allUsers = await db.select().from(usersTable);
  const userMap = new Map(allUsers.map(u => [u.id, u]));

  const allAttachments = await db.select().from(attachmentsTable).orderBy(attachmentsTable.createdAt);
  const attMap = new Map<number, typeof allAttachments>();
  for (const att of allAttachments) {
    if (!attMap.has(att.requestId)) attMap.set(att.requestId, []);
    attMap.get(att.requestId)!.push(att);
  }

  let filtered = rows.map(r => {
    const createdBy = userMap.get(r.createdById);
    const assignedTo = r.assignedToId ? userMap.get(r.assignedToId) : null;
    return {
      ...r,
      createdBy: createdBy ? { id: createdBy.id, name: createdBy.name, role: createdBy.role } : null,
      assignedTo: assignedTo ? { id: assignedTo.id, name: assignedTo.name, role: assignedTo.role } : null,
      attachments: attMap.get(r.id) || [],
    };
  });

  if (params.data.status) {
    filtered = filtered.filter(r => r.status === params.data.status);
  }

  if (params.data.assignedTo !== undefined && params.data.assignedTo !== null) {
    filtered = filtered.filter(r => r.assignedToId === params.data.assignedTo);
  }

  if (params.data.search) {
    const q = params.data.search.toLowerCase();
    filtered = filtered.filter(r =>
      (r.fromWhom && r.fromWhom.toLowerCase().includes(q)) ||
      (r.id && r.id.toString().includes(q)) ||
      (r.documentNumber && r.documentNumber.toLowerCase().includes(q)) ||
      (r.objectAddress && r.objectAddress.toLowerCase().includes(q)) ||
      (r.governmentAuthority && r.governmentAuthority.toLowerCase().includes(q)) ||
      (r.briefContent && r.briefContent.toLowerCase().includes(q)) ||
      (r.guarantor && r.guarantor.toLowerCase().includes(q))
    );
  }

  res.json(filtered);
});

router.post("/requests", async (req, res): Promise<void> => {
  const parsed = CreateRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // get next code (max id + 1, or use year + sequence)
  const [maxRow] = await db.select({ maxId: sql<number>`MAX(id)` }).from(legalRequestsTable);
  const nextCode = (maxRow?.maxId ?? 0) + 1;

  const attachmentsData = parsed.data.attachments || [];
  const { attachments: _, ...requestData } = parsed.data;

  const [inserted] = await db.insert(legalRequestsTable).values({
    code: nextCode,
    dateReceived: requestData.dateReceived ?? null,
    fromWhom: requestData.fromWhom,
    documentNumber: requestData.documentNumber ?? null,
    guarantor: requestData.guarantor ?? null,
    assignedToId: requestData.assignedToId ?? null,
    documentType: requestData.documentType ?? null,
    directionType: requestData.directionType ?? null,
    replyToDepartment: requestData.replyToDepartment ?? null,
    replyToName: requestData.replyToName ?? null,
    briefContent: requestData.briefContent,
    controlDate: requestData.controlDate ?? null,
    objectAddress: requestData.objectAddress ?? null,
    governmentAuthority: requestData.governmentAuthority ?? null,
    createdById: requestData.createdById,
    status: requestData.assignedToId ? "in_progress" : "new",
    caseClosed: false,
  }).returning();

  // Insert attachments if any
  if (attachmentsData.length > 0) {
    await db.insert(attachmentsTable).values(
      attachmentsData.map(a => ({
        requestId: inserted.id,
        fileName: a.fileName,
        fileUrl: a.fileUrl ?? null,
      }))
    );
  }

  const result = await buildRequestResponse(inserted);
  res.status(201).json(result);
});

router.get("/requests/:id", async (req, res): Promise<void> => {
  const params = GetRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db.select().from(legalRequestsTable).where(eq(legalRequestsTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  res.json(await buildRequestResponse(row));
});

router.patch("/requests/:id", async (req, res): Promise<void> => {
  const params = UpdateRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  const d = parsed.data;
  if (d.fromWhom !== undefined) updateData.fromWhom = d.fromWhom;
  if (d.dateReceived !== undefined) updateData.dateReceived = d.dateReceived;
  if (d.documentNumber !== undefined) updateData.documentNumber = d.documentNumber;
  if (d.guarantor !== undefined) updateData.guarantor = d.guarantor;
  if (d.assignedToId !== undefined) {
    updateData.assignedToId = d.assignedToId;
    if (d.assignedToId && !d.status) updateData.status = "in_progress";
    if (!d.assignedToId && !d.status) updateData.status = "new";
  }
  if (d.documentType !== undefined) updateData.documentType = d.documentType;
  if (d.directionType !== undefined) updateData.directionType = d.directionType;
  if (d.replyToDepartment !== undefined) updateData.replyToDepartment = d.replyToDepartment;
  if (d.replyToName !== undefined) updateData.replyToName = d.replyToName;
  if (d.briefContent !== undefined) updateData.briefContent = d.briefContent;
  if (d.controlDate !== undefined) updateData.controlDate = d.controlDate;
  if (d.sentAt !== undefined) updateData.sentAt = d.sentAt;
  if (d.objectAddress !== undefined) updateData.objectAddress = d.objectAddress;
  if (d.governmentAuthority !== undefined) updateData.governmentAuthority = d.governmentAuthority;
  if (d.notes !== undefined) updateData.notes = d.notes;
  if (d.status !== undefined) updateData.status = d.status;

  const [updated] = await db.update(legalRequestsTable).set(updateData).where(eq(legalRequestsTable.id, params.data.id)).returning();
  if (!updated) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  res.json(await buildRequestResponse(updated));
});

router.delete("/requests/:id", async (req, res): Promise<void> => {
  const params = DeleteRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db.delete(legalRequestsTable).where(eq(legalRequestsTable.id, params.data.id)).returning();
  if (!row) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/requests/:id/assign", async (req, res): Promise<void> => {
  const params = AssignRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = AssignRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const newStatus = parsed.data.lawyerId ? "in_progress" : "new";
  const [updated] = await db.update(legalRequestsTable)
    .set({ assignedToId: parsed.data.lawyerId, status: newStatus })
    .where(eq(legalRequestsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  res.json(await buildRequestResponse(updated));
});

router.post("/requests/:id/close", async (req, res): Promise<void> => {
  const params = CloseRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CloseRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {
    caseClosed: true,
    status: "completed",
  };
  if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;
  if (parsed.data.sentAt !== undefined) updateData.sentAt = parsed.data.sentAt;

  const [updated] = await db.update(legalRequestsTable).set(updateData).where(eq(legalRequestsTable.id, params.data.id)).returning();
  if (!updated) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  res.json(await buildRequestResponse(updated));
});

export default router;
