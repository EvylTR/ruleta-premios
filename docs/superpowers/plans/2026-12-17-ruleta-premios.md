# Ruleta de premios Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (native, live in the browser pane, as the user asked). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Ruleta pública de un giro por persona con códigos premiados + panel admin, desplegable en Vercel.
**Architecture:** Next.js App Router. El servidor elige el premio (`/api/spin`). Postgres vía `lib/db.js`: Neon si hay `DATABASE_URL`, PGlite local si no.
**Tech Stack:** Next.js 15, React 19, @neondatabase/serverless, @electric-sql/pglite, node:test.
**Spec:** docs/superpowers/specs/2026-12-17-ruleta-premios-design.md

## Global Constraints
- Sin datos personales: solo usuario Roblox (3–20 chars, `[A-Za-z0-9_]`).
- El navegador nunca decide el premio.
- Admin: `ADMIN_PASSWORD` env; sin él el admin está deshabilitado.
- Textos en español, estilo cartoon infantil.

## Review Focus
- Dos giros simultáneos del mismo usuario → solo uno cuenta (índice único parcial `user_key WHERE NOT is_test`).
- Último premio con stock 1 y dos ganadores a la vez → el segundo recibe "Sin premio" (UPDATE condicional `stock>0`).
- Todos los premios agotados → la ruleta da siempre "Sin premio", no error.
- Usuario con mayúsculas distintas → misma persona.
- Giro de admin → no gasta stock ni bloquea, salvo "giro real".

### Task 1: Lógica pura (`lib/logic.js`, test `lib/logic.test.mjs`)
- Produces: `normalizeUser(s) -> string|null`, `pickPrize(prizes, r) -> prize`, `makeCode(rand?) -> "PREMIO-XXXX-XXXX"`, `maskUser(s) -> string`.
- [ ] Tests: normaliza mayúsculas/espacios, rechaza `a`, `bad name!`; pickPrize respeta pesos (r=0 → primero, r=0.999 → último), ignora stock 0/inactivos, devuelve blank si no hay elegibles; código con formato; mask `Pepe1234 → Pe****34`.
- [ ] `node --test lib` → PASS.

### Task 2: DB + API (`lib/db.js`, `lib/auth.js`, `app/api/**`)
- Tablas `prizes`, `spins`, `settings`; seed con "Sin premio" + premios ejemplo.
- `GET /api/state`, `POST /api/spin`, `POST /api/admin/login|logout`, `GET/POST /api/admin/prizes`, `PATCH/DELETE /api/admin/prizes/[id]`, `GET /api/admin/spins`, `PATCH/DELETE /api/admin/spins/[id]`, `GET/POST /api/admin/settings`.
- [ ] Verificar con curl: giro, segundo giro bloqueado, admin ilimitado.

### Task 3: Página pública (`app/page.js`, `app/Wheel.js`, `app/globals.css`)
- [ ] Ruleta SVG que aterriza en el segmento que devolvió el servidor; confeti; ganadores recientes. Verificar en el navegador.

### Task 4: Admin (`app/admin/page.js`)
- [ ] Login, premios CRUD, giros (buscar, entregado, borrar), ajustes. Verificar en el navegador.

### Task 5: README de despliegue en Vercel
