import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const legalRequestsTable = pgTable("legal_requests", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  status: text("status", { enum: ["new", "in_progress", "completed"] }).notNull().default("new"),
  clientName: text("client_name").notNull(),
  clientPhone: text("client_phone"),
  clientEmail: text("client_email"),
  fileUrl: text("file_url"),
  fileName: text("file_name"),
  requestType: text("request_type"),
  priority: text("priority", { enum: ["low", "medium", "high"] }).notNull().default("medium"),
  notes: text("notes"),
  resolution: text("resolution"),
  assignedToId: integer("assigned_to_id").references(() => usersTable.id),
  createdById: integer("created_by_id").notNull().references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertLegalRequestSchema = createInsertSchema(legalRequestsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertLegalRequest = z.infer<typeof insertLegalRequestSchema>;
export type LegalRequest = typeof legalRequestsTable.$inferSelect;
