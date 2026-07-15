import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { CreateUserBody, DeleteUserParams } from "@workspace/api-zod";
import { randomBytes, scryptSync } from "crypto";

const router: IRouter = Router();

// Helper functions for password hashing
function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  // If password doesn't contain colon, it's a plain text password (for migration)
  if (!stored.includes(":")) {
    return password === stored;
  }
  const [salt, hash] = stored.split(":");
  const verifyHash = scryptSync(password, salt, 64).toString("hex");
  return hash === verifyHash;
}

router.get("/users", async (req, res): Promise<void> => {
  const users = await db.select({
    id: usersTable.id,
    name: usersTable.name,
    role: usersTable.role,
    email: usersTable.email,
    isActive: usersTable.isActive,
    createdAt: usersTable.createdAt,
  }).from(usersTable).orderBy(usersTable.id);
  res.json(users);
});

router.post("/users", async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, parsed.data.email));
  if (existing) {
    res.status(400).json({ error: "Пользователь с таким email уже существует" });
    return;
  }

  // Hash password if not already hashed
  let password = parsed.data.password;
  if (!password.includes(":")) {
    password = hashPassword(password);
  }

  const [user] = await db.insert(usersTable).values({
    name: parsed.data.name,
    email: parsed.data.email,
    role: parsed.data.role,
    password: password,
  }).returning();

  res.status(201).json({
    id: user.id,
    name: user.name,
    role: user.role,
    email: user.email,
    isActive: user.isActive,
    createdAt: user.createdAt,
  });
});

router.post("/users/login", async (req, res): Promise<void> => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    res.status(400).json({ error: "Email и пароль обязательны" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));

  if (!user) {
    res.status(401).json({ error: "Неверный email или пароль" });
    return;
  }

  if (!user.isActive) {
    res.status(401).json({ error: "Пользователь деактивирован" });
    return;
  }

  if (!verifyPassword(password, user.password)) {
    res.status(401).json({ error: "Неверный email или пароль" });
    return;
  }

  res.json({
    id: user.id,
    name: user.name,
    role: user.role,
    email: user.email,
    isActive: user.isActive,
    createdAt: user.createdAt,
  });
});

router.patch("/users/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const updateData: Record<string, unknown> = {};
  
  if (req.body.name !== undefined) updateData.name = req.body.name;
  if (req.body.role !== undefined) updateData.role = req.body.role;
  if (req.body.email !== undefined) updateData.email = req.body.email;
  if (req.body.isActive !== undefined) updateData.isActive = req.body.isActive;
  if (req.body.password !== undefined) updateData.password = hashPassword(req.body.password);

  const [user] = await db.update(usersTable)
    .set(updateData)
    .where(eq(usersTable.id, id))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: user.id,
    name: user.name,
    role: user.role,
    email: user.email,
    isActive: user.isActive,
    createdAt: user.createdAt,
  });
});

router.delete("/users/:id", async (req, res): Promise<void> => {
  const params = DeleteUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [user] = await db.delete(usersTable).where(eq(usersTable.id, params.data.id)).returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
