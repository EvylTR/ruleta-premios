# Ruleta de premios — diseño (aprobado 2026-12-17)

## Para qué
Sorteo de regalos reales para una comunidad de Roblox. Público infantil: debe verse cartoon (estilo "tienda de juego": marco verde brillante, cintas amarillas, letras gruesas con borde, botones grandes). Solo el estilo; nada de logos/nombres/mascotas de otro juego.

## Objetivos
- Ruleta pública: el niño escribe su usuario de Roblox, gira UNA vez, gana un código premiado o "¡Suerte la próxima!".
- El admin gira sin límite (giros marcados "prueba", no gastan stock salvo que lo elija).
- Panel admin con contraseña: premios (nombre, imagen, color, probabilidad, stock), giros (buscar, marcar entregado, borrar para permitir regirar), ajustes (pausar ruleta, bloqueo por IP on/off, texto destacado).
- Ganadores recientes con usuario parcialmente oculto.

## No-objetivos / anti-objetivos
- No pedir datos personales (dirección, nombre real, email). El admin contacta al ganador por sus canales.
- El resultado NUNCA lo decide el navegador.

## Una vez por persona (opción 1 elegida)
Usuario Roblox normalizado a minúsculas (único) + cookie del navegador + IP (hash, activable). Se sabe que es evadible; el admin revisa antes de entregar.

## Cambios pedidos durante la construcción
- Usuario verificado contra la API pública de Roblox: muestra perfil real (avatar, nombre); solo cuentas existentes; la clave de "un giro" es el ID de Roblox.
- Códigos por premio los pega el admin (uno por línea); cada ganador recibe uno distinto; cantidad = códigos libres. Sin códigos, se genera uno.
- Giros infinitos del admin: interruptor en Ajustes que aplica a la ruleta real (no hay ruleta de prueba).
- Suerte del admin: % → gana seguro en el giro N (100→1, 80→2, 70→3, cada -10% un giro más), pierde los anteriores, reinicia al ganar o al cambiar el %. Giros del admin no aparecen en "Últimos ganadores".

- Casillas de perder personalizables (varias, con mensaje propio); siempre ≥1 activa. Sin indicador visible de giros infinitos en la página pública (por directos).

## Enfoques
- **Next.js en Vercel + Postgres (Neon)** — elegido: el servidor decide el premio.
- Página estática + BaaS en el cliente — descartado: lógica de premios manipulable.
- Firebase — funciona, pero fuera del ecosistema Vercel sin ventaja.

## Decisiones del constructor
- Local sin DATABASE_URL usa PGlite (Postgres embebido) para la vista en vivo; en Vercel usa Neon.
- Admin: contraseña en `ADMIN_PASSWORD`, sesión en cookie firmada (HMAC con `ADMIN_PASSWORD`).
- Imágenes de premios: URL (sin subida de archivos).
