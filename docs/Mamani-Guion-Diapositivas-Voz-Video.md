# Guion de diapositivas — Mamani  
## Tema: Voz, video y compartir pantalla

Documento para armar **tu bloque** de la exposición (orden 6 + demo orden 8).  
Basado en lo implementado en `frontend/`, `linkchat/` y `backend/` (join Chime).

**Tipo de exposición:** técnica fuerte  
**Tiempo sugerido bloque técnico:** 8–12 min  
**Tiempo demo (después de German):** 6–8 min  

**Objetivo que el público debe entender al final:**  
> LinkChat no envía el video por Mongo ni por Socket.IO.  
> Usa **tres capas**: backend (credenciales) + Amazon Chime (media) + Firebase (quién está en la sala).  
> En móvil, Chime corre en un **WebView** y el screen share / PiP usan **Kotlin nativo**.

---

## Mapa rápido (cuántas slides)

| # | Diapositiva | Qué logras |
|---|-------------|------------|
| M0 | Portada de tu módulo | Anunciar el tema |
| M1 | Problema / meta | Por qué hace falta voz-vídeo |
| M2 | Idea clave: 3 capas | Differentiator técnico |
| M3 | Diferencia texto vs voz | No confundir Socket con Chime |
| M4 | Flujo de join (paso a paso) | Cómo se une alguien a la sala |
| M5 | Herramientas tecnológicas | Stack de tu módulo |
| M6 | Arquitectura web | React + ChimeMeetingManager |
| M7 | Arquitectura móvil | Flutter + WebView + Kotlin |
| M8 | Compartir pantalla Android | MediaProjection → frames → Chime |
| M9 | PiP y burbuja | UX de conferencia en móvil |
| M10 | Roster / usernames | Firestore + strip de conectados |
| M11 | Retos resueltos | Credibilidad técnica |
| M12 | Cierre técnico → puente a demo | Transición |
| D1–D2 | Demo en vivo | Después de German |

No hace falta más de ~12 slides técnicas. Más = se diluye.

---

## M0 — Portada

**Título:** Voz, video y compartir pantalla  
**Subtítulo:** Tiempo real avanzado en LinkChat  
**Pie:** Mamani · Módulo principal

**Poner:**
- Tu nombre
- Que este módulo cubre **web + móvil**

**No poner:** código, URLs largas.

---

## M1 — ¿Qué problema resolvemos?

**Título:** Del chat de texto a la sala de conferencia

**Poner (3–4 bullets):**
- Chat Socket.IO = mensajes, no micrófono/cámara
- La comunidad necesita **hablar y verse** en el mismo servidor
- Meta: salas de videoconferencia por canal, estilo Discord/Meet
- Debe funcionar **entre web y Android a la vez**

**Frase para decir:**  
“El chat ya existía; mi parte es que dos personas (o más) entren a la misma sala con audio, video y pantalla.”

**Captura sugerida:** screenshot de la UI de conferencia (web o móvil).

---

## M2 — Idea clave (la más importante)

**Título:** Una llamada = tres responsabilidades

**Poner una tabla o tres columnas:**

| Capa | Servicio | Qué hace |
|------|----------|----------|
| 1. Credenciales | Backend → `POST /api/voice/chime/join` | Entrega `Meeting` + `Attendee` |
| 2. Media | **Amazon Chime** (WebRTC) | Audio, video, screen share |
| 3. Roster | **Firebase Firestore** | Quién está en la sala, mute, etc. |

**Frase clave (memorízala):**  
“Mongo guarda el chat. Firestore guarda quién está en la llamada. Chime transporta el audio y el video.”

**Diagrama simple en la slide:**

```
Cliente  →  Backend (join)  →  Chime Meeting
Cliente  →  Firestore (participants)
Cliente  ↔  Chime SDK (A/V)
```

---

## M3 — Texto vs voz (para que no se mezcle)

**Título:** Dos mundos de “tiempo real”

**Poner:**

| | Canales de texto | Salas de voz/vídeo |
|--|------------------|---------------------|
| Transporte | Socket.IO | Amazon Chime |
| Persistencia mensajes | MongoDB | — (media no se guarda) |
| Lista de gente | socket / members | Firestore `participants` |
| Path típico | `/api/messages` | `/api/voice/chime/join` |

**Una línea en grande:**  
“Socket no sirve el video. Chime sí.”

---

## M4 — Flujo de join (paso a paso)

**Título:** ¿Qué pasa al entrar a una sala?

**Poner lista numerada (esta slide la vas a explicar despacio):**

1. Usuario elige canal de voz  
2. Cliente pide permisos (mic / cam)  
3. Cliente llama `POST /api/voice/chime/join` con meetingId  
   - ID: `linkchat-{serverId}-{channelId}`  
4. Backend (SDK Chime o Lambda) responde Meeting + Attendee  
5. Cliente entra a la sesión Chime  
6. Cliente escribe su presencia en Firestore  
7. UI muestra tiles + strip de conectados  

**Opcional:** mostrar solo el path del endpoint, no el JSON completo.

---

## M5 — Stack tecnológico de tu módulo

**Título:** Herramientas usadas en voz/vídeo

**Poner (chips o dos columnas):**

**Compartido**
- Amazon Chime SDK (JS)
- Firebase Firestore
- Backend Express (`JoinChimeMeetingUseCase`)
- AWS Lambda (fallback de join, si aplica)

**Web**
- `amazon-chime-sdk-js`
- `ChimeMeetingManager.js`
- `useVoiceChannel` + `VoiceChannelPanel`

**Móvil**
- Flutter + `webview_flutter`
- `assets/chime/voice.html` (mismo SDK JS)
- Kotlin: MediaProjection + PiP
- `VoiceSessionController` + `CallPipOverlay`

---

## M6 — Web (React)

**Título:** Implementación en el frontend

**Poner:**
- Flujo corto:

```
ServerPage → useVoiceChannel.join
  → ChimeMeetingManager
  → API join + Chime session
  → Firebase joinParticipant
  → VoiceChannelPanel (tiles)
```

- Controles: mute, cámara, screen share del browser (`getDisplayMedia`)
- Presencia: `FirebaseVoicePresenceRepository`

**Captura sugerida:** panel de tiles con 2 personas.

**Archivos a mencionar si preguntan:**
- `frontend/src/infrastructure/chime/ChimeMeetingManager.js`
- `frontend/src/presentation/hooks/use-voice-channel.js`

---

## M7 — Móvil (Flutter) — pieza más tuya

**Título:** Cómo el móvil ejecuta Chime

**Poner (concepto fuerte):**
- Flutter **no** usa el SDK nativo de Chime completo
- Usa un **WebView único y estable** con `voice.html`
- La UI Flutter (controles, strip, PiP) vive **alrededor** del WebView
- `CallPipOverlay` mantiene el WebView fuera del Navigator (no se destruye al navegar)

**Diagrama:**

```
CallPipOverlay
  └─ WebView (Chime JS siempre vivo)
ServerScreen
  └─ Overlay Flutter (controles + conectados)
```

**Frase:**  
“Si recreáramos el WebView al cambiar de pantalla, se caería la llamada. Por eso hay un solo host.”

---

## M8 — Compartir pantalla (Android)

**Título:** Screen share nativo

**Poner el pipeline:**

```
Usuario toca “compartir”
  → Kotlin MediaProjection (permiso del sistema)
  → ScreenCaptureService (Foreground Service)
  → frames JPEG (EventChannel)
  → Dart NativeScreenShare
  → WebView.pushScreenFrame(...)
  → Chime content share
```

**Bullets clave:**
- En Android el WebView **no** puede capturar toda la pantalla como el browser
- Por eso bajamos a nativo (MediaProjection)
- Hay diálogo del sistema de Android (obligatorio)

**Archivos:**
- `ScreenShareController.kt`
- `ScreenCaptureService.kt`
- `native_screen_share.dart`

---

## M9 — PiP y burbuja

**Título:** No perder la llamada al salir de la sala

**Poner dos modos:**

| Modo | Qué es | Tecnología |
|------|--------|------------|
| Burbuja in-app | Mini ventana flotante dentro de LinkChat | Dart `CallPipOverlay` |
| System PiP | Ventanita de Android al ir a home / otra app | Kotlin `PipController` |

**Frase:**  
“Puedes seguir en la llamada mientras navegas la app o minimizas.”

**Captura sugerida:** burbuja o PiP real.

---

## M10 — Quién está conectado

**Título:** Roster y usernames

**Poner:**
- Path Firestore: `voiceServers/{serverId}/channels/{channelId}/participants/{userId}`
- Flutter escucha el stream → actualiza `participants`
- Se empuja al WebView con `setParticipants`
- UI: strip “Conectados” muestra **@username** (no solo display name)
- External ID Chime unificado: `username|u{userId}|…` (para que web y móvil se reconozcan)

**Nota para la slide:**  
“Firestore no lleva el video; solo el estado social de la sala.”

---

## M11 — Retos técnicos (vende tu trabajo)

**Título:** Problemas que resolvimos

**Poner 4–5 retos + solución corta:**

| Reto | Solución |
|------|----------|
| Unir web y móvil en la misma sala | Mismo meetingId + mismo Chime |
| WebView destruyéndose al navegar | Un solo WebView en `CallPipOverlay` |
| Screen share en Android | MediaProjection nativo → frames a Chime |
| Diálogo de captura cancelado (PiP) | Orden correcto FGS + ActivityResult |
| Video remoto no se veía (web→móvil) | Política de bandwidth + bind de tiles en `voice.html` |
| Doble lista de conectados | Flutter strip vs barra HTML (se ocultó la del WebView) |

Elige **3** si el tiempo aprieta.

---

## M12 — Cierre técnico

**Título:** Resumen del módulo

**Poner 4 líneas grandes:**
1. Join por API → credenciales Chime  
2. Media por Chime (WebRTC)  
3. Roster por Firestore  
4. Móvil = WebView + Kotlin (PiP / screen share)

**Cierre hablado:**  
“En la demo (bloque 8) lo van a ver en vivo: web y APK en la misma sala.”

---

# Bloque 8 — Demo (también es tuyo)

## D1 — Guion de demo (slide checklist)

**Título:** Demostración — guion

**Poner solo checklist en pantalla** (tú ejecutas):

1. Abrir web (2 usuarios o 1 web + 1 APK)  
2. Entrar al **mismo servidor** y **misma sala de voz**  
3. Micrófono + cámara  
4. Ver tiles / conectados con @username  
5. Compartir pantalla (prioridad: Android o web)  
6. Minimizar app → PiP / burbuja  
7. Volver a la conferencia  

**Preparación (antes del día):**
- Despertar Render (`/health`)
- APK `releases/LinkChat-1.0.2.apk` instalado
- Cuentas de prueba listas
- Permisos de mic/cam/pantalla concedidos una vez

## D2 — URLs / artefacto

- Web: `https://linck-chat-global.vercel.app`  
- API: `https://linck-chat.onrender.com`  
- APK local para la sala  

---

# Qué NO meter en tus diapositivas

- Explicar Mongo completo, JWT o deploy (eso es de Ian / Carpio / German)
- Código fuente pegado en 20 líneas
- Facturas AWS o secretos
- Docker (no lo usamos)
- Historia larga de Firebase Core / configuración de consolas

Si preguntan algo de backend:  
“El join lo expone el API; Ian ya mostró la capa; yo consumo `Meeting` + `Attendee` y abro Chime.”

---

# Frases de oro (si se te pone nervioso)

1. “Tres capas: credenciales, media y roster.”  
2. “Socket es chat; Chime es voz y video.”  
3. “En móvil Chime vive en un WebView que no se destruye.”  
4. “Screen share en Android requiere MediaProjection nativo.”  
5. “Web y móvil se encuentran en el mismo meetingId de Chime.”

---

# Orden al hablar (cheat sheet)

```
M0 portada
M1 problema
M2 tres capas          ← detente aquí, asegúrate de que se entienda
M3 texto vs voz
M4 flujo join
M5 stack
M6 web (1 min)
M7 móvil (2–3 min)     ← tu fuerte
M8 screen share
M9 PiP
M10 roster (opcional si vas largo)
M11 retos
M12 resumen
… (German) …
D1–D2 demo
```

---

# Referencias en el repo (por si te preguntan)

| Tema | Dónde |
|------|--------|
| Arquitectura móvil voz | `linkchat/ARCHITECTURE.md` §10–12 |
| Arquitectura web voz | `frontend/ARCHITECTURE.md` §11 |
| Join backend | `backend/ARCHITECTURE.md` §8 (flujo Chime) |
| Presentación general | `docs/LinkChat-Presentacion.html` (bloque Mamani) |
| Chime JS móvil | `linkchat/assets/chime/voice.html` |
| Chime web | `frontend/src/infrastructure/chime/ChimeMeetingManager.js` |
| Screen share nativo | `android/.../ScreenShareController.kt` |

---

*Úsalo como checklist al editar PowerPoint / Canva / Google Slides o al ampliar el HTML del equipo.*
