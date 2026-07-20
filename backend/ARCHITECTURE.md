# Arquitectura del Backend — LinkChat

Documento de cómo está organizado el backend, cómo se comunican sus capas y con qué servicios externos se conecta.

**Entry point:** `src/presentation/server.js`  
**Estilo:** Clean Architecture (domain → application → infrastructure ← presentation)

---

## 0. Herramientas tecnológicas

| Herramienta | Rol en LinkChat |
|-------------|-----------------|
| **Node.js 22** (ESM) | Runtime del API |
| **npm 10** | Gestión de paquetes |
| **Express 5** | Servidor HTTP / REST |
| **Socket.IO 4** | Chat y DMs en tiempo real (WebSocket) |
| **MongoDB** + **Mongoose 9** | Base de datos y ODM |
| **jsonwebtoken (JWT)** | Sesión HTTP (`Authorization: Bearer`) |
| **bcryptjs** | Hash de contraseñas |
| **dotenv** | Variables de entorno |
| **cors** | Orígenes permitidos (web / móvil) |
| **multer** | Upload de avatares (memoria) |
| **nanoid** | IDs / códigos auxiliares |
| **Nodemailer** | Email vía SMTP |
| **Resend API** *(opcional)* | Alternativa de envío de correos |
| **AWS SDK — S3** | Almacenamiento de avatares |
| **AWS SDK — Chime Meetings** | Crear meeting / attendee de voz-vídeo |
| **AWS Lambda + API Gateway** *(opcional)* | Fallback de Chime si el SDK no tiene permisos |
| **nodemon** | Hot-reload en desarrollo (`npm run dev`) |
| **Render** *(deploy)* | Hosting típico del API en producción |

**Patrones / prácticas:** Clean Architecture · Composition Root (`container.js`) · Ports & Adapters · REST + WebSocket.

---

## 1. Vista general

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENTES                                 │
│              frontend (React)  ·  linkchat (Flutter)              │
└───────────────┬─────────────────────────────┬───────────────────┘
                │ HTTP REST (/api/*)           │ WebSocket (Socket.IO)
                ▼                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     PRESENTATION                                 │
│  server.js → http/app.js + routes/controllers                   │
│           → sockets/chat.socket.js                               │
│           → composition/container.js  (cableado DI)              │
└───────────────────────────────┬─────────────────────────────────┘
                                │ usa use-cases
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                     APPLICATION                                  │
│  use-cases (auth, server, channel, member, message, DM, voice…)  │
│  dto/                                                            │
└───────────────────────────────┬─────────────────────────────────┘
                                │ depende de ports + entities
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                       DOMAIN                                     │
│  entities · value-objects · ports (interfaces) · services        │
│  errors · constants                                              │
└───────────────────────────────▲─────────────────────────────────┘
                                │ implementa ports
┌───────────────────────────────┴─────────────────────────────────┐
│                    INFRASTRUCTURE                                │
│  Mongoose repos · JWT/bcrypt · Email · S3 · Chime/Lambda         │
│  config (db, env, cors) · PresenceRegistry                       │
└───────┬──────────┬──────────┬──────────┬──────────┬─────────────┘
        ▼          ▼          ▼          ▼          ▼
     MongoDB      JWT      SMTP/Resend    S3     Amazon Chime
```

**Regla de dependencia:** el dominio no conoce Express, Mongoose ni AWS. La infraestructura implementa los puertos; la presentation solo orquesta.

---

## 2. Arranque y ciclo de vida

```
npm start / npm run dev
        │
        ▼
src/presentation/server.js
        │
        ├─ 1. dotenv + validateEnv()     → MONGO_URI, JWT_SECRET, …
        ├─ 2. connectDB()                → MongoDB
        ├─ 3. http.createServer(app)     → Express (routes + middlewares)
        ├─ 4. new Server(httpServer)     → Socket.IO
        ├─ 5. configureChatSocket(io)
        └─ 6. listen(PORT|4000)
                 │
                 └─ SIGTERM/SIGINT → close + disconnectDB
```

**Archivos clave**

| Rol | Ruta |
|-----|------|
| Bootstrap | `src/presentation/server.js` |
| App HTTP | `src/presentation/http/app.js` |
| Composition root | `src/presentation/composition/container.js` |
| Mapa de rutas | `src/presentation/http/routes/index.js` |
| Sockets | `src/presentation/sockets/chat.socket.js` |
| Env | `.env.example` |

Pipeline HTTP en `app.js`:

```
cors → express.json → registerHttpRoutes → notFound → globalError
```

---

## 3. Capas en detalle

### 3.1 Domain (`src/domain/`)

Núcleo sin frameworks.

| Pieza | Qué contiene |
|-------|----------------|
| **entities/** | `User`, `Server`, `Channel`, `Member`, `Message`, `Invitation`, `DirectConversation`, `DirectMessage` |
| **value-objects/** | `Email`, `Username`, `Password`, `EntityId`, `MemberRole`, `MessageType`, … |
| **ports/** | Contratos: `IUserRepository`, `ITokenService`, `IVoiceService`, `IEmailService`, … |
| **services/** | `ServerBootstrapService`, `ServerPermissionService` |
| **errors/** | `AppError`, `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError` |

### 3.2 Application (`src/application/`)

Casos de uso orquestan dominio + puertos. No hablan con Express ni Mongoose directo.

Familias principales:

| Contexto | Use cases (ejemplos) |
|----------|----------------------|
| Auth | `RegisterUserUseCase`, `LoginUserUseCase`, `ValidateSessionUseCase`, reset password |
| Servers / Channels / Members | CRUD + join/leave + roles |
| Messages | `SendMessageUseCase`, `GetMessagesByChannelUseCase` |
| DMs | crear conversación, enviar, editar, borrar, status delivered/seen |
| Invitations | crear, unirse por código, deshabilitar |
| Users | perfil, guest start, listado |
| Voice | `JoinChimeMeetingUseCase` |

### 3.3 Infrastructure (`src/infrastructure/`)

Adapters que implementan los ports.

| Área | Implementación |
|------|----------------|
| Persistencia | `Mongoose*Repository` + models + mappers |
| Seguridad | `JwtTokenService`, `BcryptPasswordHasher`, códigos de verificación/invitación |
| Email | `NodemailerEmailService` (SMTP o Resend API) |
| Storage | `S3AvatarStorageService` |
| Voz | `ChimeVoiceService` (+ `LambdaVoiceAdapter` como fallback) |
| Realtime auxiliar | `PresenceRegistry` (presencia multi-socket en memoria) |
| Config | `db.js`, `env.js`, `cors.js`, `s3.js` |

### 3.4 Presentation (`src/presentation/`)

| Área | Rol |
|------|-----|
| `http/routes` | Paths Express |
| `http/controllers` | Request → use-case → response |
| `http/middlewares` | Auth JWT, upload avatar, errores |
| `sockets` | Eventos Socket.IO (chat / DMs / typing / presence) |
| `composition/container.js` | Crea repos + servicios + use-cases (DI manual) |

---

## 4. Composition root (cómo se conecta todo)

`container.js` es el único lugar que “conoce” concreciones:

```
new MongooseUserRepository()
new JwtTokenService()
new ChimeVoiceService(...)
        │
        ▼
new LoginUserUseCase({ userRepository, passwordHasher, tokenService })
new SendMessageUseCase({ messageRepository, … })
        │
        ▼
export { loginUserUseCase, sendMessageUseCase, … }
        │
        ▼
Controllers y chat.socket.js importan esos singletons
```

No hay Inversify/Nest: es inyección manual por constructores.

---

## 5. Flujo HTTP típico

Ejemplo: `POST /api/servers` (crear servidor, autenticado).

```
Cliente
  │  Authorization: Bearer <jwt>
  ▼
server.routes.js  →  requireAuth
  │                     │
  │                     ▼
  │              ValidateSessionUseCase
  │                     │  JWT + UserRepository
  │                     ▼
  │              req.user = { id, … }
  ▼
server.controller.createServer
  ▼
createServerUseCase.execute({ name, ownerId, … })
  ▼
ServerBootstrapService (domain)
  ▼
MongooseServerRepository / MemberRepository / ChannelRepository
  ▼
MongoDB
  ▼
res.status(201).json(…)
```

**Patrón general:**

```
Route → [Middleware] → Controller → UseCase → Port → Repository/Service → Externo
```

---

## 6. Mapa de rutas HTTP

Registro en `routes/index.js`:

| Prefijo | Recurso | Auth típica |
|---------|---------|-------------|
| `/`, `/health` | Health | Público |
| `/api/auth` | Register, login, me, forgot/reset password | Mixto (`/me` protegido) |
| `/api/users` | Perfil, guests, listado | `/me` protegido |
| `/api/servers` | CRUD / visibility / assert-owner | Mutaciones con auth |
| `/api/channels` | CRUD por servidor | Mutaciones con auth |
| `/api/members` | Join/leave/roles | Mutaciones con auth |
| `/api/invitations` | Códigos de invitación | Mixto |
| `/api/messages` | Historial por canal | Lectura |
| `/api/dms` | Conversaciones y mensajes directos | Auth |
| `/api/voice` | `POST /chime/join` | **Público** (hoy sin requireAuth) |
| `/uploads` | Estáticos locales | Público |

### Middleware de autenticación

`requireAuth` (`http/middlewares/auth.middleware.js`):

1. Lee `Authorization: Bearer <token>`
2. Ejecuta `ValidateSessionUseCase`
3. Pone el usuario en `req.user`

---

## 7. Tiempo real (Socket.IO)

Archivo: `presentation/sockets/chat.socket.js`.

**Importante:** el socket **no valida JWT**. La identidad llega en el evento `join_user` (`userId` en el payload). Los clientes (web/móvil) deben unir el usuario tras login.

### Rooms

| Room | Uso |
|------|-----|
| `user:{userId}` | DMs, unread, presencia personal |
| `{channelId}` | Chat de canal |
| `dm:{conversationId}` | Chat directo |

### Eventos principales

**Cliente → servidor**

| Evento | Efecto |
|--------|--------|
| `join_user` | Online + room usuario |
| `join_channel` | Entra a room de canal |
| `send_message` | Persiste + `receive_message` |
| `join_dm` / `leave_dm` | Room DM + leído/delivered |
| `send_dm` | Persiste + `receive_dm` + unread |
| `edit_dm` / `delete_dm` | Actualiza/borra DM |
| `typing_*` / `dm_typing_*` | Indicadores de escritura |
| `request_presence_snapshot` | Quién está online |
| `disconnect` | Offline |

**Servidor → cliente**

| Evento | Efecto |
|--------|--------|
| `receive_message` / `receive_dm` | Nuevo mensaje |
| `dm_message_updated` / `dm_message_deleted` | Edición / borrado |
| `dm_status_update` / `dm_unread_update` | Estado de lectura |
| `user_presence_update` / `presence_snapshot` | Presencia |
| `typing_update` / `dm_typing_update` | Typing |
| `users_list` | Usuarios en un canal (memoria) |

La **persistencia** de mensajes pasa por use-cases + Mongo. La **presencia** multi-pestaña usa `PresenceRegistry` en memoria.

---

## 8. Integraciones externas

| Servicio | Para qué | Adapter |
|----------|----------|---------|
| **MongoDB** | Datos de dominio | Mongoose repositories |
| **JWT** | Sesión HTTP | `JwtTokenService` |
| **bcrypt** | Hash de passwords | `BcryptPasswordHasher` |
| **SMTP / Resend** | Códigos (reset password; verificación email legacy) | `NodemailerEmailService` |
| **AWS S3** | Avatares | `S3AvatarStorageService` |
| **Amazon Chime** | Meetings de voz/vídeo | `ChimeVoiceService` |
| **Lambda / API Gateway** | Fallback Chime si no hay permisos SDK | `LambdaVoiceAdapter` |

**No hay Firebase en el backend.** La presencia de videollamada en los clientes usa Firebase Firestore directamente; el backend solo entrega credenciales Chime vía `/api/voice/chime/join`.

### Flujo voz (Chime)

```
Cliente (web / Flutter)
  │  POST /api/voice/chime/join  { channelId|meetingId, name, … }
  ▼
JoinChimeMeetingUseCase
  ▼
ChimeVoiceService.joinMeeting
  ├─ Con AWS keys → CreateMeeting / CreateAttendee (SDK)
  │                  + cache en MongooseChimeMeetingRepository
  └─ Sin acceso / flag → LambdaVoiceAdapter (HTTP)
  ▼
{ Meeting, Attendee }  →  cliente arranca Amazon Chime SDK
```

Referencia Lambda: `backend/aws/servidor-voz-chime.lambda.js`.

---

## 9. Bounded contexts (cómo se relacionan)

```
        ┌──────── Auth (User + JWT + email codes)
        │
        ▼
   User ──────┬────────── Servers
              │              │
              │         Channels ←── Messages (texto canal)
              │              │
              └──── Members ─┘
              │
              ├──── Invitations (join por código)
              │
              ├──── Direct Conversations / Direct Messages
              │
              └──── Voice (Chime meeting por canal/meetingId)
                         ▲
                         │ credenciales only
                    Cliente + Firebase presence (fuera del backend)
```

---

## 10. Convenciones para extender

1. **Nueva regla de negocio** → entity / domain service / use-case (no en el controller).
2. **Nueva persistencia o API externa** → port en `domain/ports` + adapter en `infrastructure`.
3. **Nuevo endpoint** → route + controller fino que solo llama al use-case.
4. **Nuevo evento realtime** → `chat.socket.js` + use-case si hay persistencia.
5. **Siempre cablear** la instancia nueva en `composition/container.js`.

---

## 11. Relación con el monorepo

| Cliente | Cómo habla con este backend |
|---------|------------------------------|
| `frontend/` | REST (`fetch`/repos HTTP) + Socket.IO client |
| `linkchat/` | REST (`ApiClient`) + Socket.IO client |
| Ambos | Chime join vía `POST /api/voice/chime/join` |
| Ambos | Presencia de llamada en **Firebase** (no en este API) |

Producción típica: backend en Render (`https://linck-chat.onrender.com`), web en Vercel.

---

*Siguiente: arquitectura de `frontend/` y luego `linkchat/`.*
