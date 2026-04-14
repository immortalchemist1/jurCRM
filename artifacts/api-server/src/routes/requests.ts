import { Router, type IRouter } from "express";
import { eq, and, isNull } from "drizzle-orm";
import { db, legalRequestsTable, usersTable } from "@workspace/db";
import {
  CreateRequestBody,
  UpdateRequestBody,
  GetRequestParams,
  UpdateRequestParams,
  AssignRequestParams,
  AssignRequestBody,
  CompleteRequestParams,
  ListRequestsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getRequestWithUsers(id: number) {
  const assignedAlias = db.$with("assigned_alias").as(
    db.select().from(usersTable)
  );

  const [row] = await db
    .select({
      id: legalRequestsTable.id,
      title: legalRequestsTable.title,
      description: legalRequestsTable.description,
      status: legalRequestsTable.status,
      clientName: legalRequestsTable.clientName,
      clientPhone: legalRequestsTable.clientPhone,
      clientEmail: legalRequestsTable.clientEmail,
      fileUrl: legalRequestsTable.fileUrl,
      fileName: legalRequestsTable.fileName,
      requestType: legalRequestsTable.requestType,
      priority: legalRequestsTable.priority,
      notes: legalRequestsTable.notes,
      resolution: legalRequestsTable.resolution,
      assignedToId: legalRequestsTable.assignedToId,
      createdById: legalRequestsTable.createdById,
      createdAt: legalRequestsTable.createdAt,
      updatedAt: legalRequestsTable.updatedAt,
    })
    .from(legalRequestsTable)
    .where(eq(legalRequestsTable.id, id));

  if (!row) return null;

  const [createdBy] = await db.select().from(usersTable).where(eq(usersTable.id, row.createdById));

  let assignedTo = null;
  if (row.assignedToId) {
    const [lawyer] = await db.select().from(usersTable).where(eq(usersTable.id, row.assignedToId));
    if (lawyer) {
      assignedTo = { id: lawyer.id, name: lawyer.name, role: lawyer.role };
    }
  }

  return {
    ...row,
    createdBy: createdBy ? { id: createdBy.id, name: createdBy.name, role: createdBy.role } : null,
    assignedTo,
  };
}

router.get("/requests", async (req, res): Promise<void> => {
  const params = ListRequestsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db
    .select({
      id: legalRequestsTable.id,
      title: legalRequestsTable.title,
      description: legalRequestsTable.description,
      status: legalRequestsTable.status,
      clientName: legalRequestsTable.clientName,
      clientPhone: legalRequestsTable.clientPhone,
      clientEmail: legalRequestsTable.clientEmail,
      fileUrl: legalRequestsTable.fileUrl,
      fileName: legalRequestsTable.fileName,
      requestType: legalRequestsTable.requestType,
      priority: legalRequestsTable.priority,
      notes: legalRequestsTable.notes,
      resolution: legalRequestsTable.resolution,
      assignedToId: legalRequestsTable.assignedToId,
      createdById: legalRequestsTable.createdById,
      createdAt: legalRequestsTable.createdAt,
      updatedAt: legalRequestsTable.updatedAt,
    })
    .from(legalRequestsTable)
    .orderBy(legalRequestsTable.createdAt);

  const allUsers = await db.select().from(usersTable);
  const userMap = new Map(allUsers.map(u => [u.id, u]));

  const filtered = rows
    .filter(r => {
      if (params.data.status && r.status !== params.data.status) return false;
      if (params.data.assignedTo !== undefined && params.data.assignedTo !== null) {
        if (r.assignedToId !== params.data.assignedTo) return false;
      }
      return true;
    })
    .map(r => {
      const createdBy = userMap.get(r.createdById);
      const assignedTo = r.assignedToId ? userMap.get(r.assignedToId) : null;
      return {
        ...r,
        createdBy: createdBy ? { id: createdBy.id, name: createdBy.name, role: createdBy.role } : null,
        assignedTo: assignedTo ? { id: assignedTo.id, name: assignedTo.name, role: assignedTo.role } : null,
      };
    });

  res.json(filtered);
});

router.post("/requests", async (req, res): Promise<void> => {
  const parsed = CreateRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [inserted] = await db.insert(legalRequestsTable).values({
    title: parsed.data.title,
    description: parsed.data.description,
    clientName: parsed.data.clientName,
    clientPhone: parsed.data.clientPhone ?? null,
    clientEmail: parsed.data.clientEmail ?? null,
    fileUrl: parsed.data.fileUrl ?? null,
    fileName: parsed.data.fileName ?? null,
    requestType: parsed.data.requestType ?? null,
    priority: parsed.data.priority,
    createdById: parsed.data.createdById,
    status: "new",
  }).returning();

  const result = await getRequestWithUsers(inserted.id);
  res.status(201).json(result);
});

router.get("/requests/:id", async (req, res): Promise<void> => {
  const params = GetRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const result = await getRequestWithUsers(params.data.id);
  if (!result) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  res.json(result);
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
  if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
  if (parsed.data.description !== undefined) updateData.description = parsed.data.description;
  if (parsed.data.clientName !== undefined) updateData.clientName = parsed.data.clientName;
  if (parsed.data.clientPhone !== undefined) updateData.clientPhone = parsed.data.clientPhone;
  if (parsed.data.clientEmail !== undefined) updateData.clientEmail = parsed.data.clientEmail;
  if (parsed.data.fileUrl !== undefined) updateData.fileUrl = parsed.data.fileUrl;
  if (parsed.data.fileName !== undefined) updateData.fileName = parsed.data.fileName;
  if (parsed.data.requestType !== undefined) updateData.requestType = parsed.data.requestType;
  if (parsed.data.priority !== undefined) updateData.priority = parsed.data.priority;
  if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;
  if (parsed.data.resolution !== undefined) updateData.resolution = parsed.data.resolution;

  const [updated] = await db.update(legalRequestsTable)
    .set(updateData)
    .where(eq(legalRequestsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  const result = await getRequestWithUsers(updated.id);
  res.json(result);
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

  const [updated] = await db.update(legalRequestsTable)
    .set({ assignedToId: parsed.data.lawyerId, status: "in_progress" })
    .where(eq(legalRequestsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  const result = await getRequestWithUsers(updated.id);
  res.json(result);
});

router.post("/requests/:id/complete", async (req, res): Promise<void> => {
  const params = CompleteRequestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [updated] = await db.update(legalRequestsTable)
    .set({ status: "completed" })
    .where(eq(legalRequestsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Request not found" });
    return;
  }

  const result = await getRequestWithUsers(updated.id);
  res.json(result);
});

export default router;
