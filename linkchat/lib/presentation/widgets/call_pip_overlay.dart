import "package:flutter/material.dart";
import "package:provider/provider.dart";
import "package:webview_flutter/webview_flutter.dart";

import "../../domain/entities/server.dart";
import "../navigation/app_navigator.dart";
import "../screens/server_screen.dart";
import "../state/session_controller.dart";
import "../state/voice_session_controller.dart";

/// Un solo WebView estable (no se desmonta al cambiar de modo).
/// Evita romper Chime al salir/entrar de PiP o de la sala.
class CallPipOverlay extends StatefulWidget {
  const CallPipOverlay({super.key, required this.child});

  final Widget child;

  @override
  State<CallPipOverlay> createState() => _CallPipOverlayState();
}

class _CallPipOverlayState extends State<CallPipOverlay> {
  static const _bubbleW = 118.0;
  static const _videoH = 148.0;

  Offset _bubbleOffset = Offset.zero;
  bool _bubbleReady = false;
  bool _openingConference = false;

  void _ensureBubbleOffset(Size size, EdgeInsets padding) {
    if (_bubbleReady) return;
    _bubbleReady = true;
    _bubbleOffset = Offset(
      size.width - _bubbleW - 20,
      size.height - _videoH - 56 - padding.bottom - 100,
    );
  }

  Server? _resolveServer(VoiceSessionController voice) {
    if (voice.activeServer != null) return voice.activeServer;
    final id = voice.activeServerId;
    if (id == null || id.isEmpty) return null;
    return Server(
      id: id,
      name: voice.activeServerName ?? "Servidor",
    );
  }

  void _openCallScreenIfNeeded(VoiceSessionController voice) {
    if (!voice.consumeOpenCallScreenRequest()) return;
    final server = _resolveServer(voice);
    if (server == null) return;
    _navigateToConference(server);
  }

  Future<void> _navigateToConference(Server server) async {
    if (_openingConference) return;
    final voice = context.read<VoiceSessionController>();

    // Ya estamos en la sala → solo enfocar (quitar burbuja).
    if (AppNavigator.isConferenceOnTop) {
      voice.activeServer = server;
      voice.setCallScreenFocused(true);
      return;
    }

    if (AppNavigator.state == null) {
      debugPrint("LinkChat: navigator no listo para abrir conferencia");
      return;
    }

    setState(() => _openingConference = true);
    voice.activeServer = server;

    try {
      // No await hasta el pop: solo disparamos el push.
      final pushed = AppNavigator.push(
        MaterialPageRoute<void>(
          settings: const RouteSettings(name: AppNavigator.conferenceRouteName),
          builder: (_) => ServerScreen(server: server),
        ),
      );
      if (pushed == null) {
        setState(() => _openingConference = false);
        return;
      }
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        voice.setCallScreenFocused(true);
        setState(() => _openingConference = false);
      });
    } catch (e, st) {
      debugPrint("LinkChat: error abriendo conferencia: $e\n$st");
      if (mounted) setState(() => _openingConference = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final voice = context.watch<VoiceSessionController>();
    final user = context.watch<SessionController>().user;
    final controller = voice.webViewController;
    final size = MediaQuery.sizeOf(context);
    final padding = MediaQuery.paddingOf(context);
    _ensureBubbleOffset(size, padding);

    final inCall = voice.isJoined || voice.isConnecting;
    final systemPip = voice.isSystemPip;
    final focused = voice.isCallScreenFocused;
    final showInAppPip =
        inCall && !focused && !systemPip && !_openingConference;

    if (voice.openCallScreenRequested) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        _openCallScreenIfNeeded(context.read<VoiceSessionController>());
      });
    }

    // Geometría del WebView: siempre el mismo hijo, solo cambia Positioned.
    double left = 0;
    double top = 0;
    double width = 1;
    double height = 1;

    if (controller != null) {
      if (systemPip || (inCall && focused)) {
        left = 0;
        top = 0;
        width = size.width;
        height = size.height;
      } else if (showInAppPip) {
        left = _bubbleOffset.dx.clamp(12.0, size.width - _bubbleW - 12);
        top = _bubbleOffset.dy.clamp(
          padding.top + 12,
          size.height - _videoH - 56 - padding.bottom - 12,
        );
        width = _bubbleW;
        height = _videoH;
      } else {
        left = 0;
        top = 0;
        width = 1;
        height = 1;
      }
    }

    return Stack(
      fit: StackFit.expand,
      children: [
        // App debajo cuando la llamada está enfocada (el video va detrás).
        if (!systemPip && !(inCall && focused)) widget.child,

        if (systemPip || (inCall && focused))
          const ColoredBox(color: Color(0xFF0B1220)),

        // Un solo WebView: solo se reposiciona, no se destruye.
        if (controller != null)
          Positioned(
            left: left,
            top: top,
            width: width,
            height: height,
            child: IgnorePointer(
              child: WebViewWidget(
                key: const ValueKey("linkchat-chime-webview"),
                controller: controller,
              ),
            ),
          ),

        // Controles de la sala encima del video (scaffold transparente).
        if (!systemPip && inCall && focused) widget.child,

        // Chrome de burbuja encima del video pequeño.
        if (showInAppPip)
          Positioned(
            left: left,
            top: top,
            child: _InAppPipChrome(
              width: _bubbleW,
              videoHeight: _videoH,
              channelName: voice.activeChannelName ?? "Llamada",
              isConnecting: voice.isConnecting,
              isMuted: voice.isMuted,
              onDrag: (delta) {
                setState(() {
                  _bubbleOffset = Offset(
                    (_bubbleOffset.dx + delta.dx)
                        .clamp(12.0, size.width - _bubbleW - 12),
                    (_bubbleOffset.dy + delta.dy).clamp(
                      padding.top + 12,
                      size.height - _videoH - 56 - padding.bottom - 12,
                    ),
                  );
                });
              },
              onExpand: () {
                final server = _resolveServer(voice);
                if (server == null) return;
                _navigateToConference(server);
              },
              onMute: user == null || voice.isConnecting
                  ? null
                  : () => voice.toggleMute(user),
              onHangup: voice.isConnecting ? null : () => voice.leave(),
            ),
          ),
      ],
    );
  }
}

class _InAppPipChrome extends StatelessWidget {
  const _InAppPipChrome({
    required this.width,
    required this.videoHeight,
    required this.channelName,
    required this.isConnecting,
    required this.isMuted,
    required this.onDrag,
    required this.onExpand,
    required this.onMute,
    required this.onHangup,
  });

  final double width;
  final double videoHeight;
  final String channelName;
  final bool isConnecting;
  final bool isMuted;
  final void Function(Offset delta) onDrag;
  final VoidCallback onExpand;
  final VoidCallback? onMute;
  final VoidCallback? onHangup;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onPanUpdate: (d) => onDrag(d.delta),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Área transparente sobre el video (tap = expandir)
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: onExpand,
              borderRadius: BorderRadius.circular(18),
              child: SizedBox(
                width: width,
                height: videoHeight,
                child: Stack(
                  children: [
                    // Borde suave encima del video
                    IgnorePointer(
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(
                            color: Colors.white.withValues(alpha: 0.16),
                          ),
                        ),
                        child: const SizedBox.expand(),
                      ),
                    ),
                    const IgnorePointer(
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.all(Radius.circular(18)),
                          gradient: LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            colors: [
                              Color(0x33000000),
                              Colors.transparent,
                              Color(0xB3000000),
                            ],
                            stops: [0, 0.4, 1],
                          ),
                        ),
                        child: SizedBox.expand(),
                      ),
                    ),
                    Positioned(
                      left: 8,
                      top: 8,
                      child: IgnorePointer(
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.black.withValues(alpha: 0.5),
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 6,
                                height: 6,
                                decoration: BoxDecoration(
                                  color: isConnecting
                                      ? const Color(0xFFFBBF24)
                                      : const Color(0xFF22C55E),
                                  shape: BoxShape.circle,
                                ),
                              ),
                              const SizedBox(width: 5),
                              Text(
                                isConnecting ? "…" : "En vivo",
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    Positioned(
                      left: 8,
                      right: 8,
                      bottom: 8,
                      child: IgnorePointer(
                        child: Text(
                          channelName,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w600,
                            fontSize: 11,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 10),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              _CircleAction(
                tooltip: isMuted ? "Activar mic" : "Silenciar",
                background: const Color(0xEE2B2D31),
                icon: Icon(
                  isMuted ? Icons.mic_off_rounded : Icons.mic_rounded,
                  size: 17,
                  color: isMuted ? const Color(0xFFF23F43) : Colors.white,
                ),
                onTap: onMute,
              ),
              const SizedBox(width: 10),
              _CircleAction(
                tooltip: "Volver a la llamada",
                background: const Color(0xFF23A559),
                icon: const Icon(
                  Icons.open_in_full_rounded,
                  size: 17,
                  color: Colors.white,
                ),
                onTap: onExpand,
              ),
              const SizedBox(width: 10),
              _CircleAction(
                tooltip: "Colgar",
                background: const Color(0xFFF23F43),
                icon: const Icon(
                  Icons.call_end_rounded,
                  size: 17,
                  color: Colors.white,
                ),
                onTap: onHangup,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _CircleAction extends StatelessWidget {
  const _CircleAction({
    required this.icon,
    required this.background,
    required this.tooltip,
    this.onTap,
  });

  final Widget icon;
  final Color background;
  final String tooltip;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    // Sin Tooltip: CallPipOverlay está fuera del Overlay del Navigator.
    return Semantics(
      label: tooltip,
      button: true,
      child: Material(
        color: background,
        shape: const CircleBorder(),
        elevation: 3,
        shadowColor: Colors.black38,
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: onTap,
          child: SizedBox(
            width: 34,
            height: 34,
            child: Center(child: icon),
          ),
        ),
      ),
    );
  }
}
