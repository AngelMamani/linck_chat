import "dart:async";
import "dart:convert";

import "package:flutter/material.dart";
import "package:flutter/services.dart";
import "package:permission_handler/permission_handler.dart";
import "package:webview_flutter/webview_flutter.dart";
import "package:webview_flutter_android/webview_flutter_android.dart";

import "../../infrastructure/native/native_screen_share.dart";
import "../../infrastructure/native/system_pip.dart";
import "../../domain/entities/server.dart";
import "../../domain/entities/user.dart";
import "../../domain/entities/voice.dart";
import "../../domain/errors/app_exception.dart";
import "../../domain/repositories/voice_repository.dart";

/// Sesión de videoconferencia: Firebase presencia + Chime (WebView + SDK JS).
class VoiceSessionController extends ChangeNotifier {
  VoiceSessionController({
    required this.presenceRepository,
    required this.meetingRepository,
  }) {
    _bindSystemPip();
  }

  final VoicePresenceRepository presenceRepository;
  final VoiceMeetingRepository meetingRepository;

  WebViewController? webViewController;
  bool bridgeReady = false;
  bool isConnecting = false;
  bool isJoined = false;
  bool isMuted = false;
  bool isDeafened = false;
  bool isVideoEnabled = false;
  bool isScreenSharing = false;
  bool hasScreenStage = false;
  /// true = usuario está en ServerScreen viendo la llamada a pantalla completa.
  bool isCallScreenFocused = false;
  /// true = ventana PiP del sistema Android (salió del app).
  bool isSystemPip = false;
  /// Pedir al overlay abrir ServerScreen (al volver del background/PiP).
  bool openCallScreenRequested = false;
  Server? activeServer;
  String? activeServerId;
  String? activeChannelId;
  String? activeChannelName;
  String? activeServerName;
  String? _localUserId;
  String? error;
  List<VoiceParticipant> participants = [];

  StreamSubscription<List<VoiceParticipant>>? _participantsSub;
  Timer? _presenceHeartbeat;
  Completer<void>? _readyCompleter;

  void _bindSystemPip() {
    final pip = SystemPip.instance;
    pip.bind();
    pip.onPipModeChanged = (inPip) {
      final wasInPip = isSystemPip;
      isSystemPip = inPip;
      if (inPip) {
        _applyImmersiveMode(false);
      } else if (wasInPip && (isJoined || isConnecting)) {
        // Volvió del PiP del sistema → abrir sala de conferencia.
        // focused lo pone ServerScreen al montar (evita tapar con HomeShell).
        if (!isCallScreenFocused && activeServer != null) {
          openCallScreenRequested = true;
        } else {
          isCallScreenFocused = true;
        }
      }
      notifyListeners();
    };
    pip.onPipHangup = () {
      leave();
    };
  }

  /// Al regresar al app: abrir sala de conferencia (sin burbuja).
  void restoreCallUiAfterBackground() {
    if (!isJoined && !isConnecting) return;
    if (!isCallScreenFocused && activeServer != null) {
      openCallScreenRequested = true;
    } else {
      isCallScreenFocused = true;
    }
    _applyImmersiveMode(false);
    notifyListeners();
  }

  bool consumeOpenCallScreenRequest() {
    if (!openCallScreenRequested) return false;
    openCallScreenRequested = false;
    return true;
  }

  Future<void> _syncSystemPip(bool enabled) async {
    await SystemPip.instance.setAutoEnterEnabled(enabled);
  }

  void setCallScreenFocused(bool focused) {
    if (isCallScreenFocused == focused) return;
    isCallScreenFocused = focused;
    if (focused) {
      openCallScreenRequested = false;
    }
    if (!focused) {
      _applyImmersiveMode(false);
    }
    notifyListeners();
  }

  Future<void> ensureWebView() async {
    if (webViewController != null) return;

    _readyCompleter = Completer<void>();

    final controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFF0B1220))
      ..addJavaScriptChannel(
        "LinkChatBridge",
        onMessageReceived: (message) {
          _onBridgeMessage(message.message);
        },
      );

    final platform = controller.platform;
    if (platform is AndroidWebViewController) {
      await platform.setMediaPlaybackRequiresUserGesture(false);
      platform.setOnPlatformPermissionRequest((request) {
        request.grant();
      });
    }

    final html = await rootBundle.loadString("assets/chime/voice.html");
    await controller.loadHtmlString(
      html,
      baseUrl: "https://app.linkchat.local/",
    );

    webViewController = controller;
  }

  void _onBridgeMessage(String raw) {
    try {
      final data = jsonDecode(raw) as Map<String, dynamic>;
      final type = data["type"]?.toString();

      switch (type) {
        case "ready":
          bridgeReady = true;
          if (_readyCompleter != null && !_readyCompleter!.isCompleted) {
            _readyCompleter!.complete();
          }
          break;
        case "joined":
          isJoined = true;
          isConnecting = false;
          error = null;
          notifyListeners();
          _pushParticipantsToWebView();
          _syncSystemPip(true);
          break;
        case "muted":
          isMuted = data["muted"] == true;
          notifyListeners();
          break;
        case "deafened":
          isDeafened = data["deafened"] == true;
          notifyListeners();
          break;
        case "video":
          isVideoEnabled = data["enabled"] == true;
          notifyListeners();
          break;
        case "screen":
          isScreenSharing = data["enabled"] == true;
          _applyImmersiveMode(hasScreenStage || isScreenSharing);
          notifyListeners();
          final sid = activeServerId;
          final cid = activeChannelId;
          final uid = _localUserId;
          if (sid != null && cid != null && uid != null) {
            presenceRepository.updateParticipant(
              serverId: sid,
              channelId: cid,
              userId: uid,
              data: {"isScreenSharing": isScreenSharing},
            );
          }
          break;
        case "screenStage":
          hasScreenStage = data["active"] == true;
          _applyImmersiveMode(hasScreenStage || isScreenSharing);
          notifyListeners();
          break;
        case "screenNativeRequest":
          // HTML pidió share nativo; en Android lo maneja Flutter.
          break;
        case "leaveRequested":
          leave();
          break;
        case "left":
          isJoined = false;
          isConnecting = false;
          isMuted = false;
          isDeafened = false;
          isVideoEnabled = false;
          isScreenSharing = false;
          hasScreenStage = false;
          isCallScreenFocused = false;
          isSystemPip = false;
          openCallScreenRequested = false;
          activeServer = null;
          _applyImmersiveMode(false);
          _syncSystemPip(false);
          notifyListeners();
          break;
        case "error":
          error = data["message"]?.toString() ?? "Error de videoconferencia.";
          isConnecting = false;
          notifyListeners();
          break;
      }
    } catch (_) {}
  }

  Future<void> _waitReady() async {
    if (bridgeReady) return;
    await ensureWebView();
    await (_readyCompleter?.future ?? Future<void>.value()).timeout(
      const Duration(seconds: 25),
      onTimeout: () {
        throw AppException("Timeout iniciando motor de videoconferencia.");
      },
    );
  }

  Future<void> join({
    required String serverId,
    required String serverName,
    required VoiceChannel channel,
    required User user,
    Server? server,
  }) async {
    if (isConnecting) return;
    if (isJoined && activeChannelId == channel.id) return;
    if (isJoined) await leave();

    isConnecting = true;
    error = null;
    activeServer = server;
    activeServerId = serverId;
    activeServerName = serverName;
    activeChannelId = channel.id;
    activeChannelName = channel.name;
    _localUserId = user.id;
    isCallScreenFocused = true;
    notifyListeners();
    _syncSystemPip(true);

    try {
      final mic = await Permission.microphone.request();
      if (!mic.isGranted) {
        throw AppException("Necesitamos el micrófono para la videoconferencia.");
      }

      final cam = await Permission.camera.request();
      if (!cam.isGranted) {
        // Se puede entrar solo con audio; la cámara se intenta luego.
      }

      await _waitReady();

      final externalMeetingId = VoiceMeetingId.build(serverId, channel.id);
      final username = user.username.trim().isNotEmpty
          ? user.username.trim()
          : (user.name.trim().isNotEmpty ? user.name.trim() : "usuario");
      final credentials = await meetingRepository.joinMeeting(
        externalMeetingId: externalMeetingId,
        attendeeName: username,
        attendeeExternalId:
            "$username|u${user.id}|${DateTime.now().millisecondsSinceEpoch}",
      );

      final chimeAttendeeId = (credentials.attendee["AttendeeId"] ??
              credentials.attendee["attendeeId"] ??
              "")
          .toString();

      await presenceRepository.joinParticipant(
        serverId: serverId,
        channelId: channel.id,
        user: user,
      );

      if (chimeAttendeeId.isNotEmpty) {
        await presenceRepository.updateParticipant(
          serverId: serverId,
          channelId: channel.id,
          userId: user.id,
          data: {
            "username": username,
            "name": user.name.trim().isNotEmpty ? user.name.trim() : username,
            "avatarUrl": user.avatarUrl,
            "chimeAttendeeId": chimeAttendeeId,
          },
        );
      }

      // Mostrar al menos al usuario local de inmediato (username real).
      participants = [
        VoiceParticipant(
          userId: user.id,
          username: username,
          name: user.name.trim().isNotEmpty ? user.name.trim() : username,
          avatarUrl: user.avatarUrl,
          isLocal: true,
        ),
      ];
      notifyListeners();
      _pushParticipantsToWebView();

      _startPresenceHeartbeat(
        serverId: serverId,
        channelId: channel.id,
        userId: user.id,
      );

      _participantsSub?.cancel();
      _participantsSub = presenceRepository
          .watchParticipants(serverId: serverId, channelId: channel.id)
          .listen(
        (list) {
          final byId = <String, VoiceParticipant>{};
          for (final p in list) {
            final id = p.userId.trim();
            if (id.isEmpty || byId.containsKey(id)) continue;
            final uname = p.username.trim().isNotEmpty
                ? p.username.trim()
                : (p.name?.trim().isNotEmpty == true
                    ? p.name!.trim()
                    : "usuario");
            byId[id] = VoiceParticipant(
              userId: id,
              username: uname,
              name: p.name,
              avatarUrl: p.avatarUrl,
              isMuted: p.isMuted,
              isDeafened: p.isDeafened,
              isLocal: id == user.id,
            );
          }
          final mapped = byId.values.toList();
          // Local primero.
          mapped.sort((a, b) {
            if (a.isLocal == b.isLocal) return 0;
            return a.isLocal ? -1 : 1;
          });
          // Si Firebase aún no trae al local, conservarlo.
          if (mapped.every((p) => !p.isLocal)) {
            mapped.insert(
              0,
              VoiceParticipant(
                userId: user.id,
                username: username,
                name: user.name.trim().isNotEmpty ? user.name.trim() : username,
                avatarUrl: user.avatarUrl,
                isMuted: isMuted,
                isDeafened: isDeafened,
                isLocal: true,
              ),
            );
          }
          participants = mapped;
          notifyListeners();
          _pushParticipantsToWebView();
        },
        onError: (Object e) {
          error = "No se pudo cargar usuarios conectados: $e";
          notifyListeners();
        },
      );

      final meetingJson = jsonEncode(credentials.meeting);
      final attendeeJson = jsonEncode(credentials.attendee);
      final optionsJson = jsonEncode({
        "displayName": username,
        "username": username,
        "channelName": channel.name,
        "serverName": serverName,
        "userId": user.id,
      });

      await webViewController!.runJavaScript(
        "window.LinkChatChime.joinMeeting($meetingJson, $attendeeJson, $optionsJson);",
      );
      _pushParticipantsToWebView();
    } catch (e) {
      isConnecting = false;
      isJoined = false;
      error = e is AppException ? e.message : e.toString();
      _syncSystemPip(false);
      notifyListeners();
      rethrow;
    }
  }

  void _applyImmersiveMode(bool immersive) {
    if (immersive) {
      SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
    } else {
      SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    }
  }

  void _pushParticipantsToWebView() {
    final controller = webViewController;
    if (controller == null) return;
    final payload = participants
        .map((p) {
          final username = p.username.trim().isNotEmpty
              ? p.username.trim()
              : (p.name != null && p.name!.trim().isNotEmpty
                  ? p.name!.trim()
                  : "usuario");
          return {
            "userId": p.userId,
            "username": username,
            // En conferencia priorizamos el username real.
            "name": username,
            "isMuted": p.isMuted,
            "isDeafened": p.isDeafened,
            "isLocal": p.isLocal,
          };
        })
        .toList();
    controller.runJavaScript(
      "window.LinkChatChime && window.LinkChatChime.setParticipants(${jsonEncode(payload)});",
    );
  }

  Future<void> toggleMute(User user) async {
    if (!isJoined || activeServerId == null || activeChannelId == null) return;
    final next = !isMuted;
    await webViewController?.runJavaScript("window.LinkChatChime.setMuted($next);");
    isMuted = next;
    if (!next && isDeafened) {
      isDeafened = false;
      await webViewController?.runJavaScript("window.LinkChatChime.setDeafened(false);");
    }
    await presenceRepository.updateParticipant(
      serverId: activeServerId!,
      channelId: activeChannelId!,
      userId: user.id,
      data: {"isMuted": next, "isDeafened": isDeafened},
    );
    notifyListeners();
  }

  Future<void> toggleDeafen(User user) async {
    if (!isJoined || activeServerId == null || activeChannelId == null) return;
    final next = !isDeafened;
    isDeafened = next;
    if (next) {
      isMuted = true;
      await webViewController?.runJavaScript("window.LinkChatChime.setMuted(true);");
      await webViewController?.runJavaScript("window.LinkChatChime.setDeafened(true);");
    } else {
      await webViewController?.runJavaScript("window.LinkChatChime.setDeafened(false);");
    }
    await presenceRepository.updateParticipant(
      serverId: activeServerId!,
      channelId: activeChannelId!,
      userId: user.id,
      data: {"isMuted": isMuted, "isDeafened": next},
    );
    notifyListeners();
  }

  Future<void> toggleCamera(User user) async {
    if (!isJoined || activeServerId == null || activeChannelId == null) return;
    final next = !isVideoEnabled;
    if (next) {
      final cam = await Permission.camera.request();
      if (!cam.isGranted) {
        error = "Permiso de cámara denegado.";
        notifyListeners();
        return;
      }
    }
    await webViewController?.runJavaScript(
      "window.LinkChatChime.setVideoEnabled($next);",
    );
    await presenceRepository.updateParticipant(
      serverId: activeServerId!,
      channelId: activeChannelId!,
      userId: user.id,
      data: {"isVideoEnabled": next},
    );
  }

  Future<void> switchCamera() async {
    if (!isJoined || !isVideoEnabled) return;
    try {
      await webViewController?.runJavaScript(
        "window.LinkChatChime.switchCamera();",
      );
    } catch (e) {
      error = e.toString();
      notifyListeners();
    }
  }

  Future<void> toggleScreenShare(User user) async {
    if (!isJoined || activeServerId == null || activeChannelId == null) return;
    final next = !isScreenSharing;
    try {
      if (NativeScreenShare.instance.isSupported) {
        if (next) {
          await Permission.notification.request();

          // Escuchar frames ANTES de iniciar la captura.
          await NativeScreenShare.instance.bind();
          NativeScreenShare.instance.onNativeStopped = () {
            isScreenSharing = false;
            hasScreenStage = false;
            webViewController?.runJavaScript(
              "window.LinkChatChime.stopNativeScreenShare();",
            );
            notifyListeners();
          };

          var pushing = false;
          NativeScreenShare.instance.listenFrames((b64, width, height) async {
            if (pushing || width <= 0 || height <= 0 || b64.isEmpty) return;
            pushing = true;
            try {
              final js =
                  "window.LinkChatChime.pushScreenFrame(${jsonEncode(b64)},$width,$height);";
              await webViewController?.runJavaScript(js);
            } catch (_) {
            } finally {
              pushing = false;
            }
          });

          // Evitar que el diálogo de captura active PiP y lo cancele al instante.
          await SystemPip.instance.setSuppressed(true);
          await SystemPip.instance.setAutoEnterEnabled(false);
          // Dar tiempo a que el sistema aplique PiP params antes del intent.
          await Future<void>.delayed(const Duration(milliseconds: 250));

          final ok = await NativeScreenShare.instance.start();
          await SystemPip.instance.setSuppressed(false);
          await _syncSystemPip(isJoined);

          if (!ok) {
            await NativeScreenShare.instance.stop();
            error =
                "Compartir pantalla cancelado o no permitido. "
                "Si no viste el diálogo del sistema, desactiva ventanas flotantes "
                "para LinkChat e inténtalo de nuevo.";
            notifyListeners();
            return;
          }

          await webViewController?.runJavaScript(
            "window.LinkChatChime.startNativeScreenShare();",
          );
        } else {
          await NativeScreenShare.instance.stop();
          await webViewController?.runJavaScript(
            "window.LinkChatChime.stopNativeScreenShare();",
          );
          isScreenSharing = false;
          hasScreenStage = false;
          _applyImmersiveMode(false);
          notifyListeners();
        }
        return;
      }

      await webViewController?.runJavaScript(
        "window.LinkChatChime.setScreenSharing($next);",
      );
    } catch (e) {
      await SystemPip.instance.setSuppressed(false);
      await NativeScreenShare.instance.stop();
      error = e is AppException ? e.message : e.toString();
      notifyListeners();
    }
  }

  void _startPresenceHeartbeat({
    required String serverId,
    required String channelId,
    required String userId,
  }) {
    _stopPresenceHeartbeat();

    Future<void> beat() async {
      try {
        await presenceRepository.heartbeatParticipant(
          serverId: serverId,
          channelId: channelId,
          userId: userId,
        );
      } catch (_) {}
    }

    // ignore: discarded_futures
    beat();
    _presenceHeartbeat = Timer.periodic(const Duration(seconds: 15), (_) {
      // ignore: discarded_futures
      beat();
    });
  }

  void _stopPresenceHeartbeat() {
    _presenceHeartbeat?.cancel();
    _presenceHeartbeat = null;
  }

  Future<void> leave() async {
    final serverId = activeServerId;
    final channelId = activeChannelId;
    final userId = _localUserId;

    _stopPresenceHeartbeat();

    try {
      await NativeScreenShare.instance.stop();
    } catch (_) {}
    try {
      await webViewController?.runJavaScript("window.LinkChatChime.leaveMeeting();");
    } catch (_) {}

    if (serverId != null && channelId != null && userId != null) {
      try {
        await presenceRepository.leaveParticipant(
          serverId: serverId,
          channelId: channelId,
          userId: userId,
        );
      } catch (_) {}
    }

    await _participantsSub?.cancel();
    _participantsSub = null;

    isJoined = false;
    isConnecting = false;
    isMuted = false;
    isDeafened = false;
    isVideoEnabled = false;
    isScreenSharing = false;
    hasScreenStage = false;
    isCallScreenFocused = false;
    isSystemPip = false;
    openCallScreenRequested = false;
    activeServer = null;
    _applyImmersiveMode(false);
    await _syncSystemPip(false);
    activeServerId = null;
    activeChannelId = null;
    activeChannelName = null;
    activeServerName = null;
    _localUserId = null;
    participants = [];
    notifyListeners();
  }

  @override
  void dispose() {
    _stopPresenceHeartbeat();
    _participantsSub?.cancel();
    super.dispose();
  }
}
