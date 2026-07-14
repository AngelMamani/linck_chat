# LinkChat (Flutter)

Cliente móvil de LinkChat con **Clean Architecture**, conectado al backend de producción.

## Capas

```
lib/
  domain/           entidades + contratos (ports)
  application/      (use cases finos vía repositorios)
  infrastructure/   HTTP, Socket.IO, storage, config
  presentation/     UI, estado, DI (composition)
```

## Config

Por defecto apunta a:

- API / Socket: `https://linck-chat.onrender.com`

Override en build:

```bash
flutter run --dart-define=API_URL=https://linck-chat.onrender.com --dart-define=SOCKET_URL=https://linck-chat.onrender.com
```

## Ejecutar

```bash
cd linkchat
flutter pub get
flutter run
```

## Funciones v1

- Auth: login, registro, verificación, forgot/reset password
- Servidores: listar, crear, unirse (público / código), canales de texto
- Chat en tiempo real (Socket.IO)
- Mensajes directos
- Perfil + logout

## Voz (Chime + Firebase)

Misma arquitectura que el web:
- **Firebase Firestore** → canales/participantes (`voiceServers/...`)
- **Backend** → `POST /api/voice/chime/join`
- **Audio** → WebView + Amazon Chime SDK JS (`assets/chime/voice.html`)

Permisos: micrófono (Android/iOS).

En el servidor: menú lateral → **Canales de voz** → Unirse. Barra inferior: mute / colgar.

