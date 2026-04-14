# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite (Tailwind CSS, shadcn/ui, Wouter)

## Application: ЮрCRM (Legal CRM)

A CRM system for managing legal requests in a company's legal department.

### Features
- Secretary creates legal requests, attaches document links, sends to legal department
- Lawyers see all requests, take them in work, fill in notes and resolution
- All users can see request status (New / In progress / Completed)
- Role-based UI: Secretary sees create form, Lawyers see dashboard
- Login by selecting a user (no password — internal tool)

### Roles
- **Секретарь (Secretary)**: Creates requests, attaches files
- **Юрист (Lawyer)**: Takes requests, fills in work results, completes requests

### Pages
- `/` — Login (select user)
- `/dashboard` — Statistics dashboard (lawyers)
- `/requests` — All requests list with filter
- `/requests/new` — Create new request (secretary)
- `/requests/:id` — Request detail with status actions

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Database Schema

- `users` — users with roles (secretary, lawyer)
- `legal_requests` — legal requests with status, client info, file attachments, lawyer assignment

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
