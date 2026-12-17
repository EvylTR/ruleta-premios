# Ruleta de Premios

Ruleta para sortear premios reales en una comunidad de Roblox.

- **Página pública** (`/`): el jugador escribe su usuario de Roblox, ve su perfil real y gira **una sola vez**.
- **Admin** (`/admin`): premios, códigos, giros y ajustes (incluye giros infinitos y suerte, solo para ti).

## Publicar en Vercel (una vez)

1. Sube esta carpeta a un repositorio de GitHub (privado está bien).
2. En [vercel.com](https://vercel.com) → **Add New → Project** → importa el repositorio. Vercel detecta Next.js solo.
3. Antes de **Deploy**, en **Environment Variables** agrega:
   - `ADMIN_PASSWORD` = una contraseña larga que solo tú sepas (mínimo 16 caracteres).
4. **Deploy**.
5. En el proyecto → **Storage → Create Database → Neon (Postgres)** → conéctala al proyecto.
   Esto agrega `DATABASE_URL` automáticamente. Luego **Deployments → ⋯ → Redeploy**.
6. Entra a `https://TU-PROYECTO.vercel.app/admin` con tu contraseña.

Las tablas y los premios de ejemplo se crean solos en la primera visita. Edítalos o bórralos desde el admin.

## Cómo funciona

- **Un giro por persona:** se bloquea por cuenta de Roblox (ID real, aunque se cambie el nombre), por navegador y, si lo activas en Ajustes, por conexión (IP). Alguien con varias cuentas de Roblox puede girar varias veces: revisa los giros antes de entregar premios grandes.
- **Códigos:** al crear/editar un premio pega tus códigos (uno por línea). Cada ganador recibe uno distinto y la cantidad se cuenta sola. Si el premio no tiene códigos, la app genera uno (`PREMIO-XXXX-XXXX`) para identificar al ganador.
- **Solo para ti (Admin → Ajustes):** "Giros infinitos" te deja girar sin límite en la ruleta real mientras tengas la sesión de admin abierta. "Mi suerte": 100% gana en el 1er giro, 80% en el 2º, 70% en el 3º… (cada 10% menos, un giro más); al ganar, la cuenta reinicia. Tus giros gastan premios reales y no salen en "Últimos ganadores".
- **Casillas de perder:** en Premios → "+ Casilla de perder" (o desmarca "Es un premio"). Escribe el mensaje que verá quien caiga ahí, ej. "¡Inténtalo de nuevo más tarde!". Puedes tener varias; siempre debe quedar al menos una activa.
- La app **no pide datos personales**. Contacta a los ganadores por tus canales.

## En tu computadora

```
npm install
npm run dev     # http://localhost:3000 (usa una base local en .data/)
npm test
```

Crea `.env.local` con `ADMIN_PASSWORD=...` para entrar al admin en local.
