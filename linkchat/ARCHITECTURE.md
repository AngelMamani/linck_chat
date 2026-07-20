# Arquitectura de LinkChat (Flutter) — App móvil

Documento de cómo está organizada la app Android/iOS (Flutter), cómo se comunican sus capas y cómo se conecta con el backend, Firebase, Amazon Chime (vía WebView) y código nativo Kotlin.

**Entry point:** `lib/main.dart` → `LinkChatApp`  
**Estilo:** Clean Architecture (domain → application → infrastructure ← presentation)  
**Versión app:** `1.0.2+3` (`pubspec.yaml`)

---

## 0. Herramientas tecnológicas

| Herramienta | Rol en LinkChat |
|-------------|-----------------|
| **Flutter** (SDK) | Framework UI multiplataforma |
| **Dart 3.9+** | Lenguaje de la app |
| **Provider 6** | Estado global (`SessionController`, `VoiceSessionController`) |
| **http** | Cliente REST hacia el backend |
| **socket_io_client 3** | Chat de canal y DMs en tiempo real |
| **flutter_secure_storage** | JWT en almacenamiento seguro |
| **shared_preferences** | Perfil de usuario en cache local |
| **firebase_core** + **cloud_firestore** | Presencia / roster de salas de voz |
| **webview_flutter** (+ Android) | Host del Amazon Chime SDK (JS en `voice.html`) |
| **amazon-chime-sdk-js** *(dentro del WebView)* | Audio, vídeo y screen share |
| **permission_handler** | Micrófono / cámara |
| **image_picker** | Avatar / imágenes de perfil |
| **cached_network_image** | Carga de imágenes remotas |
| **intl** | Fechas / formato |
| **cupertino_icons** / Material | Iconografía |
| **Kotlin (Android)** | PiP de sistema + MediaProjection (screen share) |
| **Android Foreground Service** | Captura de pantalla (`ScreenCaptureService`) |
| **flutter_lints** / **flutter_test** | Calidad y tests |
| **Render** *(API remota)* | Backend por defecto: `https://linck-chat.onrender.com` |

**Defines de build (opcionales)**

| Flag | Uso |
|------|-----|
| `--dart-define=API_URL=…` | Base REST |
| `--dart-define=SOCKET_URL=…` | Socket.IO |

**Patrones / prácticas:** Clean Architecture · Composition Root (`AppContainer`) · Ports & Adapters · Un solo WebView Chime estable · Puentes MethodChannel/EventChannel a nativo.

---

## 1. Vista general

```
┌──────────────────────────────────────────────────────────────────┐
│                     APP FLUTTER (UI)                              │
│  Auth · HomeShell · Server · DMs · Profile · CallPipOverlay      │
└───────────────────────────────┬──────────────────────────────────┘
                                │ Provider + AppContainer
                                ▼
┌──────────────────────────────────────────────────────────────────┐
│            PRESENTATION + COMPOSITION                              │
│  SessionController · VoiceSessionController                       │
│  AppNavigator · screens / widgets                                 │
│  AppContainer (DI singleton)                                      │
└───────────────────────────────┬──────────────────────────────────┘
                                │ repositories (ports)
                                ▼
┌──────────────────────────────────────────────────────────────────┐
│                         DOMAIN                                     │
│  entities · repository interfaces · AppException                  │
└───────────────────────────────▲──────────────────────────────────┘
                                │ implementaciones
┌───────────────────────────────┴──────────────────────────────────┐
│                      INFRASTRUCTURE                                │
│  ApiClient + *ApiRepository     → Backend REST                     │
│  ChatSocketService              → Backend Socket.IO                │
│  FirebaseVoicePresenceRepo      → Firestore                        │
│  Chime via WebView (voice.html) → Amazon Chime                     │
│  SystemPip / NativeScreenShare  → Kotlin MethodChannels            │
│  TokenStorage / SessionStorage  → SecureStorage + SharedPrefs      │
└───────┬──────────┬──────────┬──────────┬──────────┬──────────────┘
        ▼          ▼          ▼          ▼          ▼
   Backend API  Socket.IO  Firestore   Chime JS    Android nativo
```

**Nota:** `application/use_cases` existe (`LoginUseCase` / `RegisterUseCase`), pero la UI actual suele ir directo a repositorios / `SessionController`.

---

## 2. Arranque

```
main.dart
  → WidgetsFlutterBinding
  → Firebase.initializeApp(DefaultFirebaseOptions)
  → AppContainer.instance
  → voiceSession.ensureWebView()   // precarga Chime
  → SessionController.bootstrap()  // token → GET /api/auth/me
  → MultiProvider(Session, Voice) → LinkChatApp
       → MaterialApp(navigatorKey: AppNavigator.key)
       → builder: CallPipOverlay(child: …)   // WebView fuera del Navigator
       → _RootGate → AuthScreen | HomeShell
```

---

## 3. Capas

### 3.1 Domain (`lib/domain/`)

| Pieza | Contenido |
|-------|-----------|
| **entities/** | `User`, `Server`, `Channel`, `ChatMessage`, `Member`, DMs, `VoiceChannel`, `VoiceParticipant`, `ChimeSessionCredentials` |
| **repositories/** | Contratos: `AuthRepository`, `ServerRepository`, `ChannelRepository`, `MemberRepository`, `MessageRepository`, `InvitationRepository`, `UserProfileRepository`, `DirectMessageRepository`, `VoicePresenceRepository`, `VoiceMeetingRepository` |
| **errors/** | `AppException` |

### 3.2 Application (`lib/application/`)

| Use-case | Estado |
|----------|--------|
| `LoginUseCase`, `RegisterUseCase` | Definidos; la pantalla de auth suele usar repos/controller |

### 3.3 Infrastructure (`lib/infrastructure/`)

| Adapter | Habla con |
|---------|-----------|
| `ApiClient` + `*ApiRepository` | Backend REST (Bearer JWT) |
| `ChatSocketService` | Socket.IO |
| `FirebaseVoicePresenceRepository` | Firestore voz |
| `ChimeMeetingApiRepository` | `POST /api/voice/chime/join` |
| `TokenStorage` / `SessionStorage` | Secure storage + SharedPreferences |
| `SystemPip` / `NativeScreenShare` | Canales nativos Android |
| `AppConfig` / `firebase_options.dart` | URLs y config Firebase |

### 3.4 Presentation (`lib/presentation/`)

| Área | Rol |
|------|-----|
| `app.dart` | `MaterialApp` + gate de sesión |
| `composition/app_container.dart` | DI |
| `navigation/app_navigator.dart` | Key global + ruta conferencia |
| `state/` | Controllers Provider |
| `screens/` | Auth, home, server, DMs, profile |
| `widgets/` | `CallPipOverlay`, strip de conectados, barra voz |
| `theme/` | Tema Material |

---

## 4. Composition root — `AppContainer`

Singleton `AppContainer.instance`:

```
TokenStorage + SessionStorage
        │
        ▼
ApiClient(tokenStorage)
        │
        ├─ Auth / Server / Channel / Member / Message / Invitation / Profile / DM repos
        ├─ ChimeMeetingApiRepository
        ├─ FirebaseVoicePresenceRepository
        ├─ ChatSocketService
        └─ VoiceSessionController(presence, meeting)
```

Sesión: `saveSession` · `clearSession` (leave voz + disconnect socket + clear) · `restoreSession`.

---

## 5. Navegación y pantallas

```
CallPipOverlay (WebView Chime siempre vivo)
    └─ Navigator (AppNavigator.key)
         └─ AuthScreen
         └─ HomeShell
              ├─ Comunidades → push ServerScreen
              ├─ Mensajes    → DirectMessagesScreen → DmThreadScreen
              └─ Perfil      → ProfileScreen
```

| Pantalla / widget | Rol |
|-------------------|-----|
| `AuthScreen` | Login, register, forgot/reset (verify legacy) |
| `HomeShell` | Tabs + crear/unirse a servidores |
| `ServerScreen` | Canales texto + voz + chat + conferencia |
| `DirectMessagesScreen` / hilo | DMs REST + socket |
| `ProfileScreen` | Editar perfil + logout |
| `CallPipOverlay` | Fullscreen / burbuja in-app / system PiP |

Al salir de `ServerScreen` con llamada activa → `setCallScreenFocused(false)` → burbuja. Expandir burbuja → `AppNavigator` vuelve a la conferencia.

---

## 6. Estado (Provider)

| Controller | Responsabilidad |
|------------|-----------------|
| `SessionController` | Usuario, bootstrap, login/register, refresh, logout |
| `VoiceSessionController` | WebView Chime, join/leave, mute/cam/share, participantes, flags PiP |

Listas de servidores, mensajes, etc. = `setState` local en screens.

---

## 7. Comunicación con el backend

### URLs (`AppConfig`)

Default producción: `https://linck-chat.onrender.com` (REST y Socket).

### REST

| Área | Paths |
|------|-------|
| Auth | `/api/auth/login`, `register`, `me`, reset password… |
| Servers / members / channels / messages | Igual familia que el web |
| Invitations | crear / join / disable |
| Profile | `PATCH /api/users/me` |
| DMs | `/api/dms`, `/:id/messages` |
| Voice | `POST /api/voice/chime/join` |

### Socket.IO (`ChatSocketService`)

| Emit | On |
|------|-----|
| `join_user`, `join_channel`, `send_message`, `typing_*` | `receive_message`, `typing_update` |
| `join_dm`, `leave_dm`, `send_dm` | `receive_dm`, `dm_unread_update` |

---

## 8. Auth y sesión

```
Login / Register
  → AuthApiRepository
  → AppContainer.saveSession(user, token)
  → ChatSocketService.connect + join_user
  → HomeShell

Boot
  → TokenStorage → GET /api/auth/me → SessionController.user

Logout
  → clearSession (voz + socket + storages) → AuthScreen
```

| Dato | Clase | Tecnología |
|------|-------|------------|
| JWT | `TokenStorage` | `flutter_secure_storage` |
| User JSON | `SessionStorage` | `shared_preferences` |

---

## 9. Chat de servidor y DMs

**Texto en servidor**

```
ServerScreen
  → REST: canales + historial
  → socket.join_channel / send_message / receive_message
```

**DMs**

```
DirectMessagesScreen
  → REST list/open/historial
  → socket join_dm / send_dm / receive_dm / unread
```

Canales de **texto** = Mongo vía backend.  
Canales de **voz** = Firestore (igual que el web).

---

## 10. Voz / vídeo — WebView + nativo

```
VoiceSessionController.join
  │
  ├─1─ permisos mic (cam opcional)
  ├─2─ ChimeMeetingApiRepository → POST /api/voice/chime/join
  ├─3─ Firebase joinParticipant
  └─4─ WebView: window.LinkChatChime.joinMeeting(meeting, attendee, options)
           │
           ├─ setParticipants (roster Flutter → JS)
           ├─ mute / cam / switchCamera (JS API)
           └─ screen share:
                 ├─ Android: NativeScreenShare → frames → pushScreenFrame
                 └─ fallback: getDisplayMedia en WebView
```

### Capas de la llamada

| Responsabilidad | Dónde |
|-----------------|-------|
| Credenciales | Backend → Chime |
| Media A/V | `assets/chime/voice.html` (Chime SDK JS) en WebView |
| Roster “quién está” | Firestore + strip Flutter (`VoiceParticipantsStrip`) |
| Controles UI móvil | Flutter overlay / barras |
| System PiP | Kotlin `PipController` |
| Screen share dispositivo | Kotlin `ScreenShareController` + `ScreenCaptureService` |
| Burbuja in-app | Dart `CallPipOverlay` |

### Puente JS ↔ Dart (`LinkChatBridge`)

Eventos típicos desde JS: `ready`, `joined`, `muted`, `video`, `screen`, `screenNativeRequest`, `leaveRequested`, `left`, `error`.

---

## 11. Android nativo (Kotlin)

| Archivo | Channel / rol |
|---------|----------------|
| `MainActivity.kt` | `FlutterFragmentActivity`; registra PiP + screen share |
| `PipController.kt` | `linkchat/pip` — Picture-in-Picture de sistema |
| `ScreenShareController.kt` | `linkchat/screen_share` + frames EventChannel |
| `ScreenCaptureService.kt` | FGS `mediaProjection` |
| `AndroidManifest.xml` | PiP, mic, cámara, FGS |

Dart speja estos canales en:

- `lib/infrastructure/native/system_pip.dart`
- `lib/infrastructure/native/native_screen_share.dart`

---

## 12. Dart vs nativo vs WebView

| Concern | Dart | WebView (JS) | Kotlin |
|---------|------|--------------|--------|
| UI / auth / chat / DMs | Sí | — | — |
| REST + Socket | Sí | — | — |
| Roster voz (Firestore) | Sí | recibe `setParticipants` | — |
| Media Chime | Orquesta | Chime SDK | — |
| System PiP | Bridge | — | Sí |
| Screen share full | Bridge + push frames | Consume frames / fallback | MediaProjection |

---

## 13. Relación con el monorepo

| Pieza | Relación |
|-------|----------|
| `backend/` | Misma API REST + Socket + Chime join que el web |
| `frontend/` | Misma idea: texto en Mongo, voz en Firestore + Chime |
| Firebase | Proyecto compartido (`voiceServers/...`) |
| APK compartir | `releases/LinkChat-*.apk` (ignorado en git) |

---

## 14. Archivos ancla

```
lib/main.dart
lib/presentation/app.dart
lib/presentation/composition/app_container.dart
lib/presentation/navigation/app_navigator.dart
lib/presentation/state/session_controller.dart
lib/presentation/state/voice_session_controller.dart
lib/presentation/widgets/call_pip_overlay.dart
lib/presentation/screens/{auth,home_shell,server,direct_messages,profile}_screen.dart
lib/infrastructure/config/app_config.dart
lib/infrastructure/http/api_client.dart
lib/infrastructure/socket/chat_socket_service.dart
lib/infrastructure/firebase/firebase_voice_presence_repository.dart
lib/infrastructure/native/{system_pip,native_screen_share}.dart
assets/chime/voice.html
android/.../kotlin/com/example/linkchat/{MainActivity,PipController,ScreenShareController,ScreenCaptureService}.kt
pubspec.yaml
```

---

## 15. Convenciones para extender

1. Nuevo endpoint → interface en `domain/repositories` + `*ApiRepository` + campo en `AppContainer`.
2. Nuevo estado transversal → `ChangeNotifier` + `Provider` (como Session/Voice).
3. Cambios de media Chime → preferir `assets/chime/voice.html` + bridge; no recrear el WebView.
4. PiP / screen share Android → Kotlin + thin Dart wrapper.
5. Build para compartir: `flutter build apk --release` → copiar a `releases/`.

---

*Anterior: `frontend/ARCHITECTURE.md` · `backend/ARCHITECTURE.md`.*
