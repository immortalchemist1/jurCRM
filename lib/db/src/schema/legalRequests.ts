import { pgTable, text, serial, timestamp, integer, boolean, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const legalRequestsTable = pgTable("legal_requests", {
  id: serial("id").primaryKey(),
  code: integer("code"),
  dateReceived: date("date_received"),
  fromWhom: text("from_whom").notNull(),
  documentNumber: text("document_number"),
  guarantor: text("guarantor"),
  assignedToId: integer("assigned_to_id").references(() => usersTable.id),
  documentType: text("document_type"),
  directionType: text("direction_type"),
  replyToDepartment: text("reply_to_department"),
  replyToName: text("reply_to_name"),
  briefContent: text("brief_content").notNull(),
  caseClosed: boolean("case_closed").notNull().default(false),
  sentAt: date("sent_at"),
  controlDate: date("control_date"),
  status: text("status", { enum: ["new", "in_progress", "completed"] }).notNull().default("new"),
  notes: text("notes"),
  objectAddress: text("object_address"),
  governmentAuthority: text("government_authority"),
  createdById: integer("created_by_id").notNull().references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  // legacy fields kept nullable for compatibility
  title: text("title"),
  description: text("description"),
  clientName: text("client_name"),
  clientPhone: text("client_phone"),
  clientEmail: text("client_email"),
  fileUrl: text("file_url"),
  fileName: text("file_name"),
  requestType: text("request_type"),
  priority: text("priority"),
  resolution: text("resolution"),
});

export const insertLegalRequestSchema = createInsertSchema(legalRequestsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertLegalRequest = z.infer<typeof insertLegalRequestSchema>;
export type LegalRequest = typeof legalRequestsTable.$inferSelect;
