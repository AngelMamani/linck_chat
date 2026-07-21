# LinkChat (Flutter)

Cliente móvil de LinkChat con **Clean Architecture**, conectado al mismo backend que la web.

## Capas

```
lib/
  domain/           entidades + contratos (ports)
  application/      (use cases finos vía repositorios)
  infrastructure/   HTTP, Socket.IO, Firebase, storage, config
  presentation/     UI, estado, DI (composition)
```

## Config (API / Socket)

Por defecto apunta a producción:

- API / Socket: `https://linck-chat.onrender.com`

Override en build/run:

```bash
flutter run --dart-define=API_URL=https://TU-API --dart-define=SOCKET_URL=https://TU-API
```

## Ejecutar (dev)

```bash
cd linkchat
flutter pub get
flutter run
```

## Build APK (release)

```bash
cd linkchat
flutter pub get

# Producción (Render, default)
flutter build apk --release

# Backend custom
flutter build apk --release \
  --dart-define=API_URL=https://TU-API \
  --dart-define=SOCKET_URL=https://TU-API
```

APK generado en:

`build/app/outputs/flutter-apk/app-release.apk`

### Checklist pre-APK (compat web ↔ móvil)

- [ ] Firebase (`google-services.json`) con el mismo proyecto que la web (voz / presencia)
- [ ] Backend y Socket accesibles desde el teléfono (HTTPS)
- [ ] Permisos micrófono / cámara concedidos en la llamada de voz
- [ ] Voz: heartbeat `lastSeenAt` cada 15s (evita fantasmas compartidos con web)
- [ ] MD: ticks enviado/entregado/visto vía `dm_status_update`
- [ ] Avatares: URLs relativas `/uploads/...` se resuelven con `API_URL`
- [ ] (Opcional) firma release real en `android/app/build.gradle.kts` (hoy puede usar debug keys)

## Funciones alineadas con web

- Auth: login, registro, verificación, forgot/reset
- Servidores + canales de texto (burbujas izq/der)
- Mensajes directos + checks de estado
- Perfil + logout
- Voz: Firestore presencia + Chime (WebView) + heartbeat anti-fantasmas

## Voz (Chime + Firebase)

Misma arquitectura que el web:

- **Firebase Firestore** → canales/participantes (`voiceServers/...`)
- **Backend** → `POST /api/voice/chime/join`
- **Audio/vídeo** → WebView + Amazon Chime SDK JS (`assets/chime/voice.html`)
- **Presencia** → `join` escribe `lastSeenAt`, heartbeat 15s, prune de stale

Permisos: micrófono y cámara (Android/iOS).

En el servidor: **Canales de voz** → Unirse. Controles: mute / video / colgar.
