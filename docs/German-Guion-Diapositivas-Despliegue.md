# Guion de diapositivas — German  
## Tema: Despliegue, servicios cloud y pruebas

Documento para armar **tu bloque** de la exposición (orden 7).  
Basado en `DEPLOY.md` y la arquitectura real del monorepo.

**Tipo de exposición:** teórica-práctica  
**Tiempo sugerido:** 7–10 min  
**Importante:** **no usamos Docker**. Si sale en el enunciado del curso, explícitalo tú: elegimos PaaS managed.

**Objetivo que el público debe entender:**  
> LinkChat corre en la nube sin contenedores propios.  
> **GitHub → Render (API) + Vercel (web)**, más Atlas, Firebase y AWS.  
> La app Android se entrega como **APK**. Verificamos con health check y pruebas manuales ponta a ponta.

---

## Mapa rápido (cuántas slides)

| # | Diapositiva | Qué logras |
|---|-------------|------------|
| G0 | Portada | Anunciar tu módulo |
| G1 | Rol de la infraestructura | Cerrar el ciclo del sistema |
| G2 | Mapa de cloud (visión) | Una sola slide “wow” |
| G3 | ¿Por qué no Docker? | Anticipar la pregunta del jurado |
| G4 | Monorepo + GitHub | Origen del deploy |
| G5 | Backend en Render | Cómo vive el API |
| G6 | Frontend en Vercel | Cómo vive la web |
| G7 | MongoDB Atlas | Persistencia en cloud |
| G8 | Otros servicios cloud | Firebase, AWS, Resend, Chime |
| G9 | Variables de entorno / secretos | Seguridad ops |
| G10 | Flujo de deploy automático | Push a `main` |
| G11 | App móvil (APK) | Pieza fuera de Vercel/Render |
| G12 | Pruebas y verificación | Checklist práctico |
| G13 | Fallos típicos y fixes | Credibilidad |
| G14 | Resumen + puente a demo | Ceder a Mamani |

~12–14 slides; si hay poco tiempo corta G8/G13.

---

## G0 — Portada

**Título:** Despliegue, servicios cloud y pruebas  
**Subtítulo:** Infraestructura de LinkChat en producción  
**Pie:** German · Cierre de infraestructura

**Poner:**
- Tu nombre
- Badge: **Sin Docker · PaaS managed**

**No poner:** lista larga de env vars aún.

---

## G1 — ¿Qué toca este bloque?

**Título:** Del código a producción

**Poner (3–4 bullets):**
- Sam/Arias/Ian/Carpio/Mamani ya mostraron *qué hace* el sistema
- Tú muestras *dónde corre* y *cómo se publica*
- Clientes reales:
  - Web → Vercel  
  - API + Socket → Render  
  - Datos → MongoDB Atlas  
  - Móvil → APK release  

**Frase:**  
“Sin esta parte, el proyecto solo viviría en la laptop de alguien.”

---

## G2 — Mapa de servicios (slide estrella)

**Título:** Cloud de LinkChat

**Poner tabla grande y clara:**

| Pieza | Plataforma | URL / nota |
|-------|------------|------------|
| API + Socket.IO | **Render** | `linck-chat.onrender.com` |
| Frontend SPA | **Vercel** | `linck-chat-global.vercel.app` |
| Base de datos | **MongoDB Atlas** | DB `linkchat` |
| Presencia de voz | **Firebase Firestore** | Clientes web/móvil |
| Avatares | **AWS S3** | `us-east-1` |
| Meetings A/V | **Amazon Chime** (+ Lambda) | Join desde el API |
| Email | **Resend** (prod Free) | Reset password |
| Código | **GitHub** | branch `main` |
| App Android | APK | Distribución directa |

**Diagrama simple (opcional):**

```
Usuario → Vercel (web) / APK (móvil)
            │
            ▼
         Render (API + WS)
            │
     ┌──────┼──────┐
  Atlas   S3/Chime  (Firebase desde el cliente)
```

---

## G3 — ¿Por qué no Docker?

**Título:** Decisión de infraestructura

**Poner (honestidad académica):**

| Enfoque | LinkChat |
|---------|----------|
| Contenedores propios (Docker) | **No usado** |
| PaaS desde Git | **Sí** (Render + Vercel) |
| DB / auth media managed | Atlas, Firebase, AWS |

**Bullets para hablar:**
1. Render y Vercel **build + run** desde el repo  
2. Atlas / Firebase / AWS ya son cloud: no hace falta dockerizarlos  
3. Menos ops para el alcance del curso  
4. Deploy automático con push a `main`  

**Si preguntan “¿y Docker?”:**  
“Se podría contenerizar el backend más adelante; hoy el pipeline productivo no lo necesita.”

**No digas:** “Docker no sirve” — di “no lo necesitamos en este diseño”.

---

## G4 — Monorepo y origen del deploy

**Título:** Un repo, tres roots

**Poner:**

```
linck_chat/
  backend/   → Render (Root Directory: backend)
  frontend/  → Vercel (Root Directory: frontend)
  linkchat/  → build local APK (Flutter)
```

- Branch de producción: **`main`**
- Repo: GitHub (equipo)

**Frase:**  
“No son tres repos sueltos: un monorepo, dos deploys cloud y un build móvil.”

---

## G5 — Backend en Render

**Título:** API en producción (Render)

**Poner configuración real (sin secretos):**

| Campo | Valor |
|-------|--------|
| Root Directory | `backend` |
| Build | `npm ci --omit=dev` |
| Start | `npm start` → `server.js` |
| Node | 22.x |
| Health Check | `/health` |
| Plan | Free (puede “dormir”) |

**Bullets orales:**
- Escucha `0.0.0.0` y el `PORT` que inyecta Render  
- Sirve REST **y** Socket.IO en el mismo servicio  
- Cold start Free: primer request ~30–50 s tras inactividad  

**Demo en slide (screenshot sugerido):**
- Panel de Render o respuesta de `/health`

---

## G6 — Frontend en Vercel

**Título:** Web en producción (Vercel)

**Poner:**

| Campo | Valor |
|-------|--------|
| Root Directory | `frontend` |
| Framework | Vite |
| Build | `npm run build` |
| Output | `dist` |
| SPA | rewrite `/*` → `index.html` |

**Env de cliente (nombres, no valores secretos):**
- `VITE_API_URL` → URL de Render  
- `VITE_SOCKET_URL` → misma URL  
- `VITE_FIREBASE_*` → config del proyecto Firebase  

**Frase:**  
“El browser habla HTTPS y WebSocket al backend en Render.”

---

## G7 — MongoDB Atlas

**Título:** Persistencia en la nube

**Poner:**
- Cluster Atlas (cloud)
- Database: `linkchat`
- La URI vive solo en **Render → Environment** (`MONGO_URI`)
- Network Access debe permitir a Render (en hobby suele ser amplio)

**Qué NO va a Atlas (recordatorio 1 línea):**  
Roster de videollamada → Firestore (ya lo explicó Mamani).

**Conexión con Ian:**  
“Ian mostró el modelo Mongoose; yo muestro *dónde* corre esa base.”

---

## G8 — Resto del cloud (rápido)

**Título:** Servicios satélite

**Poner grid corto:**

| Servicio | Para qué |
|----------|----------|
| **Firebase** | Presencia salas de voz (cliente) |
| **AWS S3** | Avatares |
| **Amazon Chime / Lambda** | Credenciales de meeting |
| **Resend** | Email en Render Free (SMTP bloqueado) |

**Nota oral sobre email:**  
“En Render Free los puertos SMTP están bloqueados; por eso Resend por HTTPS.”

---

## G9 — Secretos y variables

**Título:** Configuración sin subir secretos al repo

**Poner dos columnas:**

**En Render (secretos de servidor)**
- `MONGO_URI`, `JWT_SECRET`
- `AWS_*`, `CHIME_*`
- `RESEND_*` / `SMTP_*`
- `CLIENT_URL`, `CLIENT_URL_SUFFIXES` (CORS)

**En Vercel (build del cliente)**
- `VITE_API_URL`, `VITE_SOCKET_URL`
- `VITE_FIREBASE_*`

**Reglas en grande:**
1. **No** commitear `.env`  
2. Rotar secrets si se filtraron  
3. Cambiar `VITE_*` → **redeploy** obligatorio  

---

## G10 — Pipeline de despliegue

**Título:** De `git push` a producción

**Poner flujo:**

```
Push a main (GitHub)
   ├─ Render detecta cambios en backend/ → build → restart
   └─ Vercel detecta cambios en frontend/ → vite build → CDN
```

**Puntos:**
- Deploy automático  
- Health check en Render  
- Previews de Vercel: CORS vía `CLIENT_URL_SUFFIXES`

---

## G11 — App móvil

**Título:** Android no se despliega en Vercel

**Poner:**
- Build: `flutter build apk --release`
- Artefacto: `releases/LinkChat-x.y.z.apk`
- Apunta por defecto a `https://linck-chat.onrender.com`
- El APK **no** va al git (`.gitignore`)

**Frase:**  
“La nube sirve API y web; el móvil se instala como aplicación.”

---

## G12 — Pruebas y verificación

**Título:** Cómo comprobamos que “está vivo”

**Checklist (esta slide es práctica):**

1. `GET /health` → `status: ok` + DB connected  
2. Abrir web en Vercel  
3. Login / registro → Network apunta a Render  
4. Chat en dos pestañas (Socket sin CORS roto)  
5. (Opcional) avatar S3 + entrar a voz  
6. Lint: ESLint (frontend) · `flutter_lints`  
7. Script socket CLI del backend (`npm run socket:cli`)  

**Tipo de pruebas del proyecto (sé honesto):**
- Principalmente **manuales / de aceptación** ponta a ponta  
- Health check como smoke test de infra  
- No vendamos una suite CI enorme si no existe  

---

## G13 — Fallos típicos (muy útil en defensa oral)

**Título:** Si algo falla en producción

| Síntoma | Qué revisar |
|---------|-------------|
| 503 / tarda mucho | Render Free dormido → ping `/health` |
| CORS bloqueado | `CLIENT_URL` exacta (sin `/` final) |
| Web sin API | `VITE_*` + redeploy Vercel |
| DB disconnected | `MONGO_URI` + Network Access Atlas |
| Email no llega | Usar Resend en Free |
| Voz falla | `CHIME_USE_LAMBDA` + URL Lambda |
| Avatar falla | bucket/keys S3 |

---

## G14 — Cierre → demo

**Título:** Resumen de infraestructura

**4 líneas grandes:**
1. Web en **Vercel**  
2. API+Socket en **Render**  
3. Datos en **Atlas** (+ Firebase/AWS según módulo)  
4. Móvil por **APK** · **sin Docker**

**Cierre hablado:**  
“Con el sistema ya en cloud, Mamani puede demostrar voz y video en vivo.”

---

# Qué NO meter en tus diapositivas

- Explicar Clean Architecture completa (Sam)
- Código de Mongoose / use-cases (Ian)
- Detalle de MediaProjection / Chime tiles (Mamani)
- Passwords, connection strings completas, API keys en claro
- Afirmar “usamos Docker / Kubernetes / Jenkins” si no es verdad
- Prometer CI/CD con tests automáticos si apenas hay smoke tests

---

# Frases de oro

1. “PaaS managed: Render y Vercel, no Docker.”  
2. “Un push a `main` actualiza API y web.”  
3. “Los secretos viven en el dashboard, no en GitHub.”  
4. “`/health` es nuestro smoke test de producción.”  
5. “Render Free se duerme: a veces hay que despertarlo antes de la demo.”

---

# Orden al hablar (cheat sheet)

```
G0  portada
G1  rol del bloque
G2  mapa cloud          ← slide estrella
G3  por qué no Docker   ← anticipa la pregunta
G4  monorepo
G5  Render              ← 1–2 min
G6  Vercel
G7  Atlas
G8  satélites (rápido)
G9  secretos
G10 pipeline push
G11 APK
G12 pruebas
G13 troubleshooting (si hay tiempo)
G14 cierre → Mamani demo
```

---

# Coordinación con el equipo

| Si preguntan… | Quién responde / cómo lo derivas |
|---------------|----------------------------------|
| Modelos / collections | Ian |
| JWT / roles | Carpio |
| Cómo se une la llamada | Mamani |
| Dónde corre el join Chime | Tú: “endpoint en Render; media en AWS” |
| ¿Por qué CORS? | Tú: `CLIENT_URL` entre Vercel y Render |

**Antes del día de exposición:**
1. Hacer ping a `/health` (despertar Render)  
2. Abrir la web de Vercel  
3. Confirmar que `main` está desplegado  
4. Tener a Mamani listo con APK/cuentas para la demo  

---

# Referencias en el repo

| Tema | Archivo |
|------|---------|
| Deploy detallado | `DEPLOY.md` |
| Arquitectura backend / env | `backend/ARCHITECTURE.md` |
| Arquitectura frontend (VITE_*) | `frontend/ARCHITECTURE.md` |
| APK / AppConfig móvil | `linkchat/ARCHITECTURE.md` |
| Presentación general | `docs/LinkChat-Presentacion.html` (bloque German) |

---

*Úsalo como checklist al armar PowerPoint / Canva / Google Slides.*
