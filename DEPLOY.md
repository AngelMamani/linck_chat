# LinkChat — Despliegue (Render + Vercel)

Documento de lo configurado el **12 de julio de 2026** para producción.

---

## Resumen

| Servicio | Plataforma | URL |
|----------|------------|-----|
| Backend (API + Socket.IO) | Render | https://linck-chat.onrender.com |
| Frontend | Vercel | https://linck-chat-global.vercel.app |
| Repo | GitHub | https://github.com/AngelMamani/linck_chat |
| Branch | — | `main` |

Health check del backend: https://linck-chat.onrender.com/health

---

## 1. Backend en Render

### Servicio

| Campo | Valor |
|-------|--------|
| Name | `linck_chat` |
| Language | Node |
| Branch | `main` |
| Region | Oregon (US West) |
| Root Directory | `backend` |
| Build Command | `npm ci --omit=dev` |
| Start Command | `npm start` |
| Instance Type | Free |
| Health Check Path | `/health` |
| URL primaria | https://linck-chat.onrender.com |

### Comportamiento en runtime

- Escucha en `0.0.0.0` y usa el `PORT` que asigna Render (ej. `10000`).
- Entrypoint: `node src/presentation/server.js`
- Node: `22.x` (según `backend/package.json`)

### Environment Variables (Render)

| Variable | Valor / notas |
|----------|----------------|
| `NODE_ENV` | `production` |
| `MONGO_URI` | Connection string de MongoDB Atlas (`…/linkchat?retryWrites=true&w=majority…`) — **secreto en el dashboard** |
| `MONGO_DB_NAME` | `linkchat` |
| `JWT_SECRET` | Secret de producción — **secreto en el dashboard** (no usar el de desarrollo) |
| `CLIENT_URL` | `https://linck-chat-global.vercel.app` |
| `CLIENT_URL_SUFFIXES` | `-aa190623.vercel.app` (previews de Vercel del team) |
| `AWS_REGION` | `us-east-1` |
| `AWS_ACCESS_KEY_ID` | Credencial AWS — **secreto en el dashboard** |
| `AWS_SECRET_ACCESS_KEY` | Credencial AWS — **secreto en el dashboard** |
| `AWS_S3_BUCKET` | Nombre del bucket S3 de avatars (completar si aún falta) |
| `CHIME_VOICE_API_URL` | `https://9v1fgc9ahf.execute-api.us-east-1.amazonaws.com/default/servidor-voz-chime` |
| `CHIME_USE_LAMBDA` | `true` |
| `SMTP_HOST` | Host SMTP (ej. `smtp.gmail.com`) — requerido para enviar códigos de verificación |
| `SMTP_PORT` | `587` (o `465` si `SMTP_SECURE=true`) |
| `SMTP_SECURE` | `false` (o `true` en puerto 465) |
| `SMTP_USER` | Usuario SMTP — **secreto en el dashboard** |
| `SMTP_PASS` | Contraseña / app password SMTP — **secreto en el dashboard** |
| `SMTP_FROM` | Remitente visible, ej. `LinkChat <noreply@tudominio.com>` |
| `RESEND_API_KEY` | **Recomendado en Render Free** — API key de Resend (HTTPS; evita el bloqueo SMTP) |
| `RESEND_FROM` | Remitente Resend, ej. `LinkChat <onboarding@resend.dev>` o dominio verificado |

**No configurar `PORT`:** Render lo inyecta solo.

**Importante — Render Free bloquea SMTP** (puertos `25`, `465`, `587`). Gmail SMTP **no funciona** en el plan Free: la UI se queda cargando y luego falla.

Opciones:
1. **Recomendado en Free:** usa [Resend](https://resend.com) (API HTTPS, puerto 443):
   - `RESEND_API_KEY` = tu API key
   - `RESEND_FROM` = remitente verificado (ej. `LinkChat <onboarding@resend.dev>` solo envía a tu email de Resend; para producción verifica un dominio)
2. **O** sube el servicio de Render a un plan de pago para desbloquear SMTP y seguir con `SMTP_*` (Gmail).

Las variables `SMTP_*` siguen siendo válidas en local y en Render de pago.

### Nota Free de Render

Las instancias Free se duermen sin tráfico. El primer request tras inactividad puede tardar ~30–50 s.

---

## 2. Frontend en Vercel

### Proyecto

| Campo | Valor |
|-------|--------|
| Project Name | `linck-chat-global` |
| Team | Angel's projects (Hobby) |
| Repo | `AngelMamani/linck_chat` |
| Branch | `main` |
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |
| URL | https://linck-chat-global.vercel.app |

### Environment Variables (Vercel)

Entornos: **Production** y **Preview**.

| Variable | Valor |
|----------|--------|
| `VITE_API_URL` | `https://linck-chat.onrender.com` |
| `VITE_SOCKET_URL` | `https://linck-chat.onrender.com` |
| `VITE_FIREBASE_API_KEY` | `AIzaSyDLSW5L4VS-QPvlVRCJu2CMePQ1UED9KDA` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `linkchat-7ea1d.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | `linkchat-7ea1d` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `linkchat-7ea1d.firebasestorage.app` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `801606678580` |
| `VITE_FIREBASE_APP_ID` | `1:801606678580:web:d8f383616d13913cfc3261` |

Las variables `VITE_*` se embeben en el build. Si cambias alguna, hay que **Redeploy** en Vercel.

---

## 3. MongoDB Atlas

| Concepto | Valor |
|----------|--------|
| Cluster | SamCluster (Atlas) |
| Database | `linkchat` |
| Network Access | Debe permitir conexiones desde Render (típicamente `0.0.0.0/0` en hobby) |

La URI completa vive solo en **Render → Environment**.

---

## 4. Flujo de la app en producción

```
Usuario
  → https://linck-chat-global.vercel.app  (frontend Vite)
  → HTTPS + WebSocket → https://linck-chat.onrender.com
  → Express + Socket.IO
  → MongoDB Atlas
  → AWS S3 (avatars) / Chime Lambda (voz)
  → Firebase (presencia de voz en el cliente)
```

CORS en el backend acepta el origen de Vercel vía `CLIENT_URL` y previews vía `CLIENT_URL_SUFFIXES`.

---

## 5. Verificación rápida

1. Backend: abrir https://linck-chat.onrender.com/health → `{"status":"ok","db":"connected"}`.
2. Frontend: abrir https://linck-chat-global.vercel.app.
3. Login / registro y comprobar que las peticiones van a `linck-chat.onrender.com`.
4. Socket: chat en tiempo real sin errores de CORS en consola.
5. (Opcional) Avatar S3 y canal de voz Chime.

---

## 6. Si algo falla

| Síntoma | Qué revisar |
|---------|-------------|
| 503 / cold start lento | Free de Render dormido; esperar o hacer ping a `/health` |
| CORS bloqueado | `CLIENT_URL` en Render = URL exacta de Vercel (sin `/` final) |
| Frontend sin API | `VITE_API_URL` / `VITE_SOCKET_URL` y redeploy en Vercel |
| Mongo disconnected | `MONGO_URI`, Network Access en Atlas |
| Avatars fallan | `AWS_S3_BUCKET` y credenciales AWS |
| Voz falla | `CHIME_USE_LAMBDA=true` y `CHIME_VOICE_API_URL` |

---

## 7. Seguridad

- **No** subir `.env` ni secretos al repo.
- Rotar `JWT_SECRET`, password de Mongo y keys AWS si alguna vez se pegaron en chats o issues.
- Los valores `VITE_FIREBASE_*` son de cliente (van en el bundle); restringe dominios autorizados en la consola de Firebase.

---

## 8. Commits / deploy automático

- **Render:** auto-deploy en push a `main` (cambios bajo `backend/` si Root Directory está en `backend`).
- **Vercel:** auto-deploy en push a `main` (Root Directory `frontend`).
