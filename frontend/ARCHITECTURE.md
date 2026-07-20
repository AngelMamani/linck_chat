# Arquitectura del Frontend — LinkChat

Documento de cómo está organizado el cliente web (React), cómo se comunican sus capas y cómo se conecta con el backend, Firebase y Amazon Chime.

**Entry point:** `src/presentation/main.jsx` → `App.jsx`  
**Estilo:** Clean Architecture (domain → application → infrastructure ← presentation)

---

## 0. Herramientas tecnológicas

| Herramienta | Rol en LinkChat |
|-------------|-----------------|
| **React 19** | UI y composición de pantallas |
| **React DOM 19** | Render en el navegador |
| **Vite 8** | Bundler, dev server y build de producción |
| **@vitejs/plugin-react** | Soporte JSX / Fast Refresh |
| **JavaScript (ESM)** | Lenguaje del cliente (sin TypeScript en app) |
| **Tailwind CSS 4** | Estilos utility-first |
| **@tailwindcss/vite** | Integración Tailwind con Vite |
| **Socket.IO Client 4** | Chat de canal y DMs en tiempo real |
| **amazon-chime-sdk-js** | Audio, vídeo y screen share (WebRTC vía Chime) |
| **amazon-chime-sdk-component-library-react** | Componentes auxiliares Chime |
| **Firebase JS SDK 12** | Firestore = presencia / roster de salas de voz |
| **lucide-react** | Iconos de la UI |
| **styled-components** | Estilos de componentes (p. ej. Chime UI) |
| **ESLint 10** | Linting (`eslint`, react-hooks, react-refresh) |
| **Vercel** *(deploy)* | Hosting SPA (`vercel.json` rewrite → `index.html`) |

**Variables de entorno clave**

| Variable | Uso |
|----------|-----|
| `VITE_API_URL` | Base del backend REST (prod) |
| `VITE_SOCKET_URL` | URL Socket.IO (prod; en local → `localhost:4000`) |

**Dev local:** proxy Vite `/api` → `http://localhost:4000`.

**Patrones / prácticas:** Clean Architecture · Composition Root (`container.js`) · Ports & Adapters · Routing manual (`history` API) · Estado en `App` + hooks (sin Redux/Zustand).

---

## 1. Vista general

```
┌──────────────────────────────────────────────────────────────────┐
│                        NAVEGADOR                                  │
│  Landing · Auth · AppShell · Server · DMs · Profile · Voice UI   │
└───────────────────────────────┬──────────────────────────────────┘
                                │ pages / hooks importan use-cases
                                ▼
┌──────────────────────────────────────────────────────────────────┐
│              PRESENTATION + COMPOSITION                           │
│  App.jsx (estado + routing manual)                                │
│  pages/ · components/ · hooks/                                    │
│  composition/container.js  ← DI único                             │
└───────────────────────────────┬──────────────────────────────────┘
                                │ use-cases
                                ▼
┌──────────────────────────────────────────────────────────────────┐
│                       APPLICATION                                  │
│  use-cases (auth, servers, channels, DMs, voice…) + DTOs          │
└───────────────────────────────┬──────────────────────────────────┘
                                │ ports
                                ▼
┌──────────────────────────────────────────────────────────────────┐
│                         DOMAIN                                     │
│  ports · errors · VoiceMeetingId · constants                      │
└───────────────────────────────▲──────────────────────────────────┘
                                │ implementaciones
┌───────────────────────────────┴──────────────────────────────────┐
│                      INFRASTRUCTURE                                │
│  HttpClient + *ApiRepository  →  Backend REST                      │
│  Socket.IO (en hooks/pages)   →  Backend realtime                  │
│  FirebaseVoicePresenceRepo    →  Firestore (presencia voz)         │
│  ChimeMeetingManager          →  Amazon Chime + join API           │
│  Local*Storage                →  localStorage (sesión)             │
└───────┬─────────────┬─────────────┬─────────────┬────────────────┘
        ▼             ▼             ▼             ▼
   Backend API   Socket.IO    Firestore     Amazon Chime
```

**Nota:** Socket.IO **no** está encapsulado en un repositorio de infrastructure; vive en hooks/páginas de presentation (`server.jsx`, `use-direct-messages.js`).

---

## 2. Arranque

```
index.html
    → src/presentation/main.jsx
         → initializeTheme()
         → <App />
              → getStoredSessionUseCase (localStorage)
              → getRoute(pathname)  // routing manual
              → pantallas según route + sesión
```

**Dev:** Vite proxy `/api` → `http://localhost:4000` (`vite.config.js`).  
**Prod:** `VITE_API_URL` + `VITE_SOCKET_URL` (p. ej. Render).  
**Deploy:** `vercel.json` reescribe `/*` → `index.html` (SPA).

---

## 3. Capas

### 3.1 Domain (`src/domain/`)

| Pieza | Contenido |
|-------|-----------|
| **ports/** | `IAuthRepository`, `IUserRepository`, `IServerRepository`, `IMemberRepository`, `IInvitationRepository`, `IChannelRepository`, `IMessageRepository`, `IDirectMessageRepository`, `IVoiceMeetingRepository`, `IVoicePresenceRepository`, `IAuthTokenStorage`, `ICurrentUserStorage` |
| **errors/** | `AppError`, etc. |
| **value-objects/** | `VoiceMeetingId` → `linkchat-{serverId}-{channelId}` |
| **constants/** | Labels de status de usuario |

Los ports son clases abstractas (“método no implementado”).

### 3.2 Application (`src/application/`)

Use-cases que orquestan ports. Export central: `use-cases/index.js`.

| Familia | Ejemplos |
|---------|----------|
| Auth / sesión | `LoginUserUseCase`, `RegisterUserUseCase`, `SaveAuthSessionUseCase`, `GetStoredSessionUseCase`, `ClearAuthSessionUseCase`, reset password |
| Servers / miembros | `GetMyServersUseCase`, `CreateServerUseCase`, join/leave, roles, visibility |
| Invitaciones | `ResolveInvitationUseCase`, `JoinInvitationUseCase`, create/list/disable |
| Canales texto | `GetServerChannelsUseCase`, create/delete, `GetChannelMessagesUseCase` |
| Voz (metadatos) | `CreateVoiceChannelUseCase`, `DeleteVoiceChannelUseCase`, `BuildVoiceMeetingIdUseCase` |
| DMs | `ListDirectConversationsUseCase`, `OpenDirectConversationUseCase`, `GetDirectMessagesUseCase` |
| Perfil | `UpdateProfileUseCase`, `StartGuestUserUseCase` (guest no cableado al router actual) |

DTOs/mappers: `application/dto/mappers.js` (`toUserDto`, `toServerDto`, …).

### 3.3 Infrastructure (`src/infrastructure/`)

| Adapter | Habla con |
|---------|-----------|
| `HttpClient` + `*ApiRepository` | Backend REST (`Authorization: Bearer`) |
| `FirebaseVoicePresenceRepository` | Firestore presencia / canales de voz |
| `ChimeMeetingManager` | Chime SDK + `POST /api/voice/chime/join` |
| `LocalAuthTokenStorage` / `LocalCurrentUserStorage` | `localStorage` |
| `ThemeStorage` | Tema (forzado dark en práctica) |

### 3.4 Presentation (`src/presentation/`)

| Área | Rol |
|------|-----|
| `App.jsx` | Estado lifted + navegación + pantallas |
| `pages/` | Landing, auth, home, server, DMs, profile, invite |
| `components/` | `AppShell`, modales, voice panel/bar, avatars… |
| `hooks/` | Voz, DMs, unread, presencia por canal |
| `composition/container.js` | Instancias de repos + use-cases |

---

## 4. Composition root

`presentation/composition/container.js`:

```
LocalAuthTokenStorage + LocalCurrentUserStorage
        │
        ▼
HttpClient(tokenStorage)
        │
        ├─ AuthApiRepository, ServerApiRepository, … 
        ├─ ChimeMeetingApiRepository
        └─ FirebaseVoicePresenceRepository
                │
                ▼
        new XxxUseCase(repos…)
                │
                ▼
export const loginUserUseCase = …
export const voicePresenceRepository = …
```

Las páginas **importan use-cases del container** (no hay React Context de DI).

---

## 5. Routing y pantallas

Routing **manual** con `history.pushState` / `popstate` (sin React Router).

| Path | Pantalla | Auth |
|------|----------|------|
| `/` | Landing | Público |
| `/login`, `/register` | Auth | Público |
| `/invite/:code` | Join invite | Mixto |
| `/app` | Home / chat / server seleccionado | Requiere sesión |
| `/app/profile` | Perfil | Sesión |
| `/app/messages` | Mensajes directos | Sesión |

Sin sesión en rutas `/app*`: redirect a `/login`.

### Shell

`AppShell` envuelve la app autenticada: sidebar de servidores, acceso a DMs (badge unread), perfil, unirse por invitación.

Flujo típico post-login:

```
/app → AppHome (memberships)
         ├─ sin servers → onboarding crear/unirse
         └─ con servers → ChatHome / ServerPage
```

---

## 6. Estado

**No hay** Redux, Zustand ni Context global de dominio.

| Dónde | Qué guarda |
|-------|------------|
| `App.jsx` | `currentUser`, `selectedServer`, `userServers`, `directMessagesOpen`, `dmTargetUser`, `pendingInvite`, `route` |
| Pages / components | `useState` local |
| Hooks | `useVoiceChannel`, `useDirectMessages`, `useDirectMessagesUnread`, `useVoiceChannelsPresence` |

---

## 7. Comunicación con el backend

### URLs

| Canal | Cómo se resuelve |
|-------|------------------|
| REST | `VITE_API_URL` + path `/api/...` (dev: proxy Vite) |
| Socket | `VITE_SOCKET_URL` o `http://localhost:4000` |

### REST (repos → endpoints)

| Repositorio | Endpoints principales |
|-------------|----------------------|
| `AuthApiRepository` | `/api/auth/register`, `login`, `me`, verify/reset password |
| `UserApiRepository` | `/api/users`, `/start`, `PATCH /me` |
| `ServerApiRepository` | `/api/servers` CRUD / visibility / assert-owner |
| `MemberApiRepository` | `/api/members/me`, join/leave, roles |
| `InvitationApiRepository` | get/join/create/list/disable |
| `ChannelApiRepository` | `/api/channels/server/:id`, create, delete |
| `MessageApiRepository` | `/api/messages/channel/:id` |
| `DirectMessageApiRepository` | `/api/dms`, `/:id/messages` |
| `ChimeMeetingApiRepository` | `POST /api/voice/chime/join` |

### Socket.IO (presentation)

**Chat de canal** (`server.jsx`)

| Emit | On |
|------|-----|
| `join_channel`, `send_message`, `typing_*` | `receive_message`, `typing_update`, `error_message` |

**DMs** (`use-direct-messages.js`)

| Emit | On |
|------|-----|
| `join_user`, `join_dm` / `leave_dm`, `send_dm`, `edit_dm`, `delete_dm`, typing, presence snapshot | `receive_dm`, updates, unread, presence, typing |

**Badge unread** (`use-direct-messages-unread.js`): `join_user` + `dm_unread_update` / `receive_dm` + refresh REST.

---

## 8. Auth y sesión

```
AuthPage
  → loginUserUseCase / registerUserUseCase
  → App.handleAuthenticated
  → saveAuthSessionUseCase  → localStorage (token + user)
  → navigate("/app")

Boot
  → getStoredSessionUseCase → currentUser en App

HttpClient
  → Authorization: Bearer <token> en cada request

Logout
  → clearAuthSessionUseCase → navigate("/")
```

Registro actual: entra directo (sin flujo de verificación de email obligatorio). Reset de password sigue por código email.

---

## 9. Chat de servidor (texto)

```
ServerPage
  → GetServerChannelsUseCase + GetChannelMessagesUseCase   (REST/Mongo)
  → socket.join_channel
  → send_message  ↔  receive_message
```

Canales de **texto** viven en el backend (Mongo).  
Canales de **voz** se listan/crean en **Firestore** (no en Mongo).

---

## 10. Mensajes directos

```
/app/messages → DirectMessagesPage
  → ListDirectConversationsUseCase / OpenDirectConversationUseCase
  → GetDirectMessagesUseCase (historial)
  → socket join_dm + send_dm (tiempo real)
```

Desde un servidor se puede abrir DM con un miembro (`App.handleMessageUser` → `dmTargetUser`).

---

## 11. Voz / vídeo — el puente triple

```
ServerPage
  │
  ├─ useVoiceChannelsPresence  →  Firestore (quién está en cada sala)
  │
  └─ useVoiceChannel.join
        │
        ├─1─ BuildVoiceMeetingIdUseCase
        │         → linkchat-{serverId}-{channelId}
        │
        ├─2─ ChimeMeetingManager.join
        │         → POST /api/voice/chime/join  (backend)
        │         → DefaultMeetingSession (SDK Chime)
        │         → audio / video / screen share
        │
        └─3─ FirebaseVoicePresenceRepository.joinParticipant
                  → voiceServers/{serverId}/channels/.../participants
```

UI: `VoiceChannelPanel` (tiles) + `VoiceConnectedBar`.

| Responsabilidad | Servicio |
|-----------------|----------|
| Credenciales de reunión | Backend → Chime |
| Media (audio/vídeo/pantalla) | Amazon Chime SDK en el browser |
| Quién está en la sala / mute flags | Firebase Firestore |

Paths Firestore típicos: `voiceServers/{serverId}/channels`, `…/participants`, `…/signaling`.

---

## 12. Bounded contexts en la UI

```
Auth/Session (localStorage)
        │
        ▼
   AppShell ── servidores (memberships REST)
        │
        ├─ ServerPage
        │     ├─ texto: REST historial + Socket canal
        │     └─ voz: Firestore canales + Chime media
        │
        ├─ DirectMessagesPage: REST + Socket DM
        │
        └─ ProfilePage: PATCH usuario
```

---

## 13. Archivos ancla

| Rol | Ruta |
|-----|------|
| Entry | `src/presentation/main.jsx` |
| App / routing | `src/presentation/App.jsx` |
| DI | `src/presentation/composition/container.js` |
| Use-cases | `src/application/use-cases/index.js` |
| Ports | `src/domain/ports/index.js` |
| HTTP | `src/infrastructure/http/HttpClient.js` |
| Chime | `src/infrastructure/chime/ChimeMeetingManager.js` |
| Firebase voz | `src/infrastructure/firebase/FirebaseVoicePresenceRepository.js` |
| Shell | `src/presentation/components/app-shell.jsx` |
| Servidor | `src/presentation/pages/server.jsx` |
| DMs hook | `src/presentation/hooks/use-direct-messages.js` |
| Voz hook | `src/presentation/hooks/use-voice-channel.js` |

---

## 14. Relación con el monorepo

| Pieza | Rol frente al frontend |
|-------|------------------------|
| `backend/` | REST + Socket.IO + Chime join |
| `linkchat/` (Flutter) | Misma API; misma idea Chime + Firebase presence |
| Firebase | Compartido entre web y móvil para roster de voz |

---

## 15. Convenciones para extender

1. Nuevo caso de negocio → use-case en `application` + port si hace falta.
2. Nueva API REST → método en port + `*ApiRepository` + cablear en `container.js`.
3. Nueva pantalla → page + ruta en `getRoute` / `App.jsx`.
4. Nuevo evento realtime → hook o page (hoy el socket vive en presentation).
5. No meter lógica de negocio en componentes de UI.

---

*Anterior: `backend/ARCHITECTURE.md` · Siguiente: `linkchat/` (Flutter).*
