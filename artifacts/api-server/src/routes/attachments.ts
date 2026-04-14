import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, attachmentsTable } from "@workspace/db";
import { AddAttachmentBody, AddAttachmentParams, DeleteAttachmentParams, ListAttachmentsParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/requests/:id/attachments", async (req, res): Promise<void> => {
  const params = ListAttachmentsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const attachments = await db
    .select()
    .from(attachmentsTable)
    .where(eq(attachmentsTable.requestId, params.data.id))
    .orderBy(attachmentsTable.createdAt);

  res.json(attachments);
});

router.post("/requests/:id/attachments", async (req, res): Promise<void> => {
  const params = AddAttachmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = AddAttachmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [attachment] = await db.insert(attachmentsTable).values({
    requestId: params.data.id,
    fileName: parsed.data.fileName,
    fileUrl: parsed.data.fileUrl ?? null,
  }).returning();

  res.status(201).json(attachment);
});

router.delete("/attachments/:id", async (req, res): Promise<void> => {
  const params = DeleteAttachmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [att] = await db.delete(attachmentsTable).where(eq(attachmentsTable.id, params.data.id)).returning();

  if (!att) {
    res.status(404).json({ error: "Attachment not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
