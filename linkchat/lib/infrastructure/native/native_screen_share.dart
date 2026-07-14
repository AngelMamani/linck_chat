import "dart:async";
import "dart:io";

import "package:flutter/services.dart";

/// Captura nativa de pantalla completa (MediaProjection en Android).
class NativeScreenShare {
  NativeScreenShare._();
  static final NativeScreenShare instance = NativeScreenShare._();

  static const _method = MethodChannel("linkchat/screen_share");
  static const _events = EventChannel("linkchat/screen_share_frames");

  StreamSubscription<dynamic>? _framesSub;
  bool _running = false;
  void Function()? onNativeStopped;

  bool get isRunning => _running;
  bool get isSupported => Platform.isAndroid;

  Future<void> bind() async {
    if (!isSupported) return;
    _method.setMethodCallHandler((call) async {
      if (call.method == "onStopped") {
        _running = false;
        onNativeStopped?.call();
      }
    });
  }

  Future<bool> start() async {
    if (!isSupported) return false;
    if (_running) return true;
    try {
      final ok = await _method.invokeMethod<bool>("start");
      _running = ok == true;
      return _running;
    } on PlatformException catch (e) {
      _running = false;
      throw PlatformException(
        code: e.code,
        message: e.message ?? "No se pudo iniciar captura de pantalla",
        details: e.details,
      );
    }
  }

  void listenFrames(void Function(String b64, int width, int height) onFrame) {
    _framesSub?.cancel();
    _framesSub = _events.receiveBroadcastStream().listen((event) {
      if (event is! Map) return;
      final map = Map<String, dynamic>.from(event);
      final b64 = map["b64"]?.toString();
      final w = map["w"];
      final h = map["h"];
      if (b64 == null || b64.isEmpty) return;
      onFrame(
        b64,
        w is int ? w : int.tryParse("$w") ?? 0,
        h is int ? h : int.tryParse("$h") ?? 0,
      );
    });
  }

  Future<void> stop() async {
    await _framesSub?.cancel();
    _framesSub = null;
    if (!isSupported) {
      _running = false;
      return;
    }
    try {
      await _method.invokeMethod<void>("stop");
    } catch (_) {}
    _running = false;
  }
}
