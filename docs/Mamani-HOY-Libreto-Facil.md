# HOY EXPONES — Mamani (versión fácil)

Léelo en voz alta 2 veces antes de salir.  
Tiempo técnico: **~10 min** · Demo después: **~7 min**

---

## La idea que DEBES dejar clara (repítela)

> **Mongo** = chat de texto  
> **Firestore** = quién está en la llamada  
> **Chime** = audio, video y pantalla  

Si solo recuerdas eso, ya ganaste.

---

# DICCIONARIO FÁCIL (qué es / qué hace cada cosa)

Léelo como si se lo explicaras a un amigo.  
En la expo puedes decir: **“X es… y sirve para…”**

## Piezas de tu módulo

| Palabra rara | En cristiano | ¿Qué hace en LinkChat? |
|--------------|--------------|-------------------------|
| **Amazon Chime** | Servicio de AWS para llamadas | Transporta **micrófono, cámara y pantalla** entre personas. Es el “Meet” de nuestra app. |
| **Chime SDK** | Librería / código que usa el cliente | El navegador o el WebView del celular **entran a la reunión** Chime y mandan/reciben audio-vídeo. |
| **WebRTC** | Tecnología de internet para media en tiempo real | Es el “motor” por debajo de Chime: envía audio/vídeo **directo entre peers** con baja latencia. Tú no programas WebRTC a mano; Chime lo usa. |
| **Endpoint de join** | URL del API para “entrar a la sala” | `POST /api/voice/chime/join`. El cliente pide permiso de reunión; el backend responde **Meeting + Attendee** (las “llaves” de la sala). |
| **Meeting** | La sala de Chime | Identifica la reunión compartida (todos los de ese canal entran al mismo Meeting). |
| **Attendee** | Tu asiento en esa sala | Credencial de **esa persona** dentro del Meeting (quién eres para Chime). |
| **meetingId** | Nombre interno de la sala | En LinkChat: `linkchat-{serverId}-{channelId}`. Así web y móvil caen en la **misma** reunión. |
| **Firebase / Firestore** | Base de datos en tiempo real de Google | Guarda **quién está en la sala** (roster): userId, username, mute, etc. **No** lleva el video. |
| **Roster / participants** | Lista de conectados | La gente que aparece arriba (“Conectados”). Sale de Firestore. |
| **Socket.IO** | Canal en tiempo real para eventos | Sirve el **chat de texto**, typing, DMs. **No** sirve el video. |
| **MongoDB** | Base de datos principal del backend | Guarda usuarios, servidores, mensajes de texto, DMs… **No** guarda el stream de la llamada. |
| **Backend / API (Render)** | Servidor Node/Express en la nube | Auth, CRUD, Socket, y el **join** de Chime. |
| **Lambda (AWS)** | Función en la nube (plan B) | Si el SDK directo falla, el join puede pedirse por Lambda. Mismo resultado: Meeting + Attendee. |
| **WebView** | “Navegador chiquito” dentro de la app | En Flutter, ahí corre `voice.html` con el SDK JS de Chime. |
| **voice.html** | Página HTML/JS dentro del APK | Implementa la reunión: tiles, mic, cam, pantalla. |
| **CallPipOverlay** | Capa Flutter encima de toda la app | Mantiene el **WebView vivo** (fullscreen, burbuja o detrás). |
| **MediaProjection** | API de Android | Permiso del sistema para **capturar la pantalla** del celular. |
| **Foreground Service** | Servicio de Android visible | Mantiene la captura de pantalla activa aunque cambies de app. |
| **PiP (Picture-in-Picture)** | Ventanita flotante del sistema | Sigues en llamada al minimizar Android. |
| **Burbuja in-app** | Mini ventana dentro de LinkChat | Sigues en llamada al salir de la pantalla de la sala, sin salir de la app. |
| **getDisplayMedia** | API del navegador | En **web**, pedir compartir pantalla (más fácil que en Android). |
| **Tile** | Cuadro de video | Cada cámara o pantalla compartida en la grilla. |
| **Content share** | Pantalla compartida en Chime | El stream de “pantalla” (no la cámara). |
| **MethodChannel / EventChannel** | Puente Flutter ↔ Kotlin | Flutter pide “comparte pantalla” / “activa PiP”; Kotlin responde y manda frames. |

## Otras palabras que pueden salir

| Palabra | Qué significa aquí |
|---------|-------------------|
| **Cliente** | La app que usa la persona: **web (React)** o **móvil (Flutter)**. |
| **Peer** | Otro participante en la llamada. |
| **Presencia** | “Estoy online / estoy en esta sala”. |
| **Mute / Deafen** | Silenciar mic / silenciar lo que oyes. |
| **CORS** | Regla del backend que deja hablar a la web de Vercel. (Más de German/Carpio.) |
| **JWT** | Token de login. Sirve para API; la media la abre Chime con Attendee. |

---

# CÓMO SE CONECTAN (quién habla con quién)

## Dibujo mental (explícalo así)

```
 PERSONA A (web React)              PERSONA B (app Flutter)
        │                                    │
        │ 1) Login / token                   │ 1) Login / token
        ▼                                    ▼
              BACKEND en Render
         (Express + Socket.IO + join Chime)
        │                 │
        │ texto           │ join
        ▼                 ▼
     MongoDB          Amazon Chime
   (mensajes)      (Meeting + Attendee)
                          │
                          ▼
                    AUDIO / VIDEO / PANTALLA
                   (WebRTC vía Chime SDK)
        
   Además, A y B escriben/leen en:
                    FIREBASE FIRESTORE
                 (quién está en la sala)
```

## Conexiones una por una (para decirlas)

### 1) Cliente ↔ Backend (Render)
- **Quién:** Web y móvil  
- **Cómo:** HTTPS REST (`/api/...`)  
- **Para qué en tu módulo:** pedir el **join** (`/api/voice/chime/join`)  
- **También:** login, servidores, historial de chat (otras partes del equipo)

### 2) Cliente ↔ Backend por Socket.IO
- **Quién:** Web y móvil  
- **Cómo:** WebSocket (Socket.IO)  
- **Para qué:** chat de texto en vivo, typing, DMs  
- **No para:** micrófono ni cámara

### 3) Backend ↔ Amazon Chime (o Lambda)
- **Quién:** el servidor  
- **Cómo:** AWS SDK o HTTP a Lambda  
- **Para qué:** crear/entrar a la reunión y devolver **Meeting + Attendee** al cliente  
- **Importante:** el backend **no** transmite el video; solo da las llaves

### 4) Cliente ↔ Amazon Chime (media)
- **Quién:** Web (SDK JS) y móvil (SDK JS dentro del WebView)  
- **Cómo:** Chime SDK → por debajo **WebRTC**  
- **Para qué:** escuchar, hablar, verse, ver pantalla compartida  
- **Entre quiénes:** Persona A ↔ Persona B (y más) **a través de Chime**, no a través de Mongo

### 5) Cliente ↔ Firebase Firestore
- **Quién:** Web y móvil (directo desde el cliente)  
- **Cómo:** SDK de Firebase  
- **Para qué:** anunciar “entré a la sala”, leer lista de conectados, mute flags  
- **Path típico:** `voiceServers/{server}/{channel}/participants/{userId}`  
- **No habla con:** el stream de video

### 6) Dentro del móvil: Flutter ↔ WebView ↔ Kotlin
- **Flutter ↔ WebView:** manda `joinMeeting`, mute, cam, `pushScreenFrame`  
- **Flutter ↔ Kotlin:** PiP y captura de pantalla (MediaProjection)  
- **Kotlin → Flutter → WebView:** frames de pantalla → Chime content share

### 7) Backend ↔ MongoDB Atlas
- **Para qué:** datos del sistema (users, mensajes…)  
- **En tu expo:** menciónalo solo para contrastar: “el video no va aquí”

## Tabla rápida “se conecta con…”

| Yo soy… | Me conecto con… | Para… |
|---------|-----------------|-------|
| Web / App | Backend REST | Join + resto de API |
| Web / App | Backend Socket | Chat texto |
| Backend | Chime / Lambda | Crear llaves de reunión |
| Web / App | Chime SDK | Audio/video/pantalla |
| Web / App | Firestore | Lista de conectados |
| App Flutter | WebView (`voice.html`) | Correr Chime en móvil |
| App Flutter | Kotlin | PiP + screen share |
| Backend | MongoDB | Chat y datos (no media) |

## Frase para la expo (conexiones)

**Diles:**  
“El cliente primero habla con nuestro backend para pedir las llaves de la sala.  
Con esas llaves, el cliente se conecta a Amazon Chime y ahí viaja el audio y el video, usando WebRTC por debajo.  
Al mismo tiempo, el cliente escribe en Firebase quién entró, para que todos vean la lista de conectados.  
El chat de texto es otro camino: Socket.IO al backend y Mongo.  
En el celular, además, Flutter habla con un WebView para Chime y con Kotlin para PiP y compartir pantalla.”

---

## Antes de empezar (1 minuto)

1. Abre: https://linck-chat.onrender.com/health  
2. Abre: https://linck-chat-global.vercel.app  
3. Ten el APK listo / celular con sesión  
4. Respira. Habla lento. Señala la diapositiva.

---

# LIBRETO (di lo que está en “Diles”)

## M0 — Portada (~20 s)

**Diles:**  
“Hola, soy Mamani. Mi parte es voz, video y compartir pantalla.  
Es el módulo de videoconferencia de LinkChat, en web y en el celular.”

---

## M1 — Problema (~45 s)

**Diles:**  
“Antes ya teníamos chat de texto. Eso manda letras, no micrófono ni cámara.  

Lo que yo resolví es: que varias personas entren a la **misma sala**,  
puedan **hablarse**, **verse** y **compartir pantalla**,  
como Discord o Google Meet… pero dentro de LinkChat.  

Y que funcione juntos: alguien en la **web** y alguien en el **celular**.”

---

## M2 — Las 3 capas (LA MÁS IMPORTANTE) (~90 s)

**Párate aquí. Habla despacio.**

**Diles:**  
“Una llamada no usa una sola tecnología. Usa **tres capas**:

**Uno — Credenciales.**  
El celular o la web le pide al backend: ‘quiero entrar a esta sala’.  
El backend responde con los datos de la reunión de Amazon Chime.  
Eso es el endpoint de join.

**Dos — Media.**  
Amazon Chime se encarga del audio, el video y la pantalla.  
Eso viaja por WebRTC. No pasa por Mongo.

**Tres — Roster.**  
Firebase Firestore guarda quién está en la sala:  
quién entró, si está muteado, etc.

Resumen fácil:  
**Mongo guarda el chat.  
Firestore guarda quién está.  
Chime lleva la voz y el video.**”

*(Mira al público y pregunta con la mirada si se entendió. Si alguien asiente, sigue.)*

---

## M3 — Texto vs voz (~40 s)

**Diles:**  
“No hay que confundir dos tipos de tiempo real:

- El **chat** usa Socket.IO.  
- La **videollamada** usa Amazon Chime.

Socket no sirve para transmitir video.  
Chime sí.”

---

## M4 — Cómo entras a una sala (~60 s)

**Diles:**  
“Cuando alguien entra a una sala de voz, pasa esto:

1. Elige el canal de voz.  
2. La app pide permiso de micrófono y cámara.  
3. Llama al backend: join de Chime.  
4. El backend le da Meeting y Attendee.  
5. Entra a la sesión de Chime.  
6. Se anota en Firestore: ‘yo estoy aquí’.  
7. La pantalla muestra los videos y la lista de conectados.

El ID de la sala es siempre el mismo formato:  
`linkchat` + servidor + canal.  
Así web y móvil caen en la **misma** reunión.”

---

## M5 — Herramientas (~40 s)

**Diles:**  
“Las herramientas principales de mi módulo son:

- Amazon Chime, para el media.  
- Firebase Firestore, para la lista de gente.  
- El backend Express, solo para el join.  

En web usamos React con el SDK de Chime.  
En móvil usamos Flutter, pero Chime corre dentro de un WebView.  
Y en Android, Kotlin para PiP y compartir pantalla.”

---

## M6 — Web (~45 s)

**Diles:**  
“En la web el flujo es directo:

La página del servidor llama a un hook,  
ese hook abre ChimeMeetingManager,  
pide el join al API,  
entra a Chime,  
se registra en Firebase,  
y el panel muestra las cámaras.

Compartir pantalla en web es más fácil:  
el navegador ya tiene `getDisplayMedia`.”

---

## M7 — Móvil (TU FUERTE) (~90 s)

**Diles:**  
“En el celular es la parte más compleja, y es donde más trabajé.

Flutter no usa un SDK nativo completo de Chime.  
Usa un **WebView**: una página HTML adentro de la app,  
con el mismo SDK de Chime en JavaScript.

Ese WebView **no se destruye** al cambiar de pantalla.  
Vive en un overlay estable.  

¿Por qué?  
Porque si el WebView se recrea, **se cae la llamada**.  
Por eso hay un solo host siempre vivo.

Alrededor del WebView, Flutter pinta los controles,  
la lista de conectados y la burbuja.”

---

## M8 — Compartir pantalla (~60 s)

**Diles:**  
“Compartir pantalla en Android no se puede hacer igual que en el navegador.  
El WebView no captura toda la pantalla del celular.

Entonces bajamos a nativo con Kotlin:

1. El usuario toca compartir.  
2. Android pide permiso con MediaProjection.  
3. Un servicio en primer plano captura frames.  
4. Dart los recibe.  
5. Se los manda al WebView.  
6. Chime los transmite como pantalla compartida.

Es más trabajo, pero funciona de verdad en el dispositivo.”

---

## M9 — PiP y burbuja (~40 s)

**Diles:**  
“También cuidamos la experiencia al salir de la sala:

- **Burbuja dentro de la app:** sigues en llamada y puedes volver.  
- **PiP de Android:** si minimizas el celular, queda la ventanita del sistema.

Así no se corta la conferencia al navegar.”

---

## M10 — Conectados (~30 s) *(salta si vas largo)*

**Diles:**  
“La lista de ‘quién está’ sale de Firestore.  
Mostramos el **@username**, para que se reconozcan igual en web y móvil.  
Firestore no manda video: solo el estado social de la sala.”

---

## M11 — Retos (~50 s)

**Diles:**  
“Tres problemas duros que resolvimos:

1. **Web y móvil juntos** → mismo meetingId de Chime.  
2. **Que no se caiga al navegar** → un solo WebView estable.  
3. **Screen share en Android** → captura nativa con MediaProjection.

También arreglamos que el video de la web se vea bien en el móvil,  
y que no saliera doble la lista de conectados.”

---

## M12 — Cierre técnico (~30 s)

**Diles:**  
“Resumo mi módulo en cuatro puntos:

1. El API solo da las llaves de la reunión.  
2. Chime lleva audio, video y pantalla.  
3. Firestore dice quién está.  
4. En móvil: WebView + Kotlin para PiP y screen share.

Después del despliegue de German,  
en la demo lo vamos a ver en vivo.”

*(Siéntate / cede el turno.)*

---

# DESPUÉS — DEMO (bloque 8)

## Checklist mientras demuestras

Di poco. Muestra mucho.

1. “Abrimos la web…”  
2. “Entramos al mismo servidor y a la misma sala de voz…”  
3. “Activamos micrófono y cámara…”  
4. “Aquí se ven los conectados con @username…”  
5. “Ahora comparto pantalla…”  
6. “Minimizo… queda PiP / burbuja…”  
7. “Vuelvo a la conferencia…”

Si algo falla:  
“El backend Free a veces se duerme; refresco `/health` y reintentamos.”  
No te disculpes 1 minuto. Arregla y sigue.

---

# SI TE PONEN NERVIOSO — 5 frases

1. “Tres capas: credenciales, media y roster.”  
2. “Socket es chat; Chime es voz y video.”  
3. “En móvil Chime vive en un WebView que no se destruye.”  
4. “En Android el screen share es nativo con MediaProjection.”  
5. “Web y móvil se encuentran en el mismo meetingId.”

---

# SI TE PREGUNTAN

| Pregunta | Respuesta corta |
|----------|-----------------|
| ¿El video se guarda en Mongo? | No. Mongo es chat. El media va por Chime. |
| ¿Para qué Firebase? | Solo para saber quién está en la sala. |
| ¿Por qué WebView en móvil? | Para reutilizar el SDK JS de Chime y mantener una sola sesión estable. |
| ¿Y el backend qué hace en voz? | Solo el join: te da Meeting y Attendee. |
| ¿Por qué no Docker en tu parte? | Eso es de German. Yo consumo servicios ya desplegados. |
| ¿JWT en la llamada? | La sesión de usuario es JWT; el media lo maneja Chime con el attendee. |

---

# VERSIÓN ULTRA CORTA (si te cortan el tiempo)

Habla solo esto (3 minutos):

1. Problema: chat no alcanza; hace falta videollamada.  
2. Tres capas: API → Chime → Firestore.  
3. Web: Chime en React.  
4. Móvil: WebView + Kotlin (PiP / pantalla).  
5. Demo después.

---

# Orden mental (apunta en un papel)

```
Problema
→ 3 capas
→ Socket ≠ Chime
→ Join paso a paso
→ Web corto
→ Móvil fuerte
→ Screen share
→ PiP
→ Retos
→ Resumen
```

Tú puedes, mi king. Habla lento y repite las 3 capas.
