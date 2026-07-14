import "dart:io";

import "package:flutter/services.dart";

/// Picture-in-Picture del sistema Android (salir del app → ventana Meet).
class SystemPip {
  SystemPip._();
  static final SystemPip instance = SystemPip._();

  static const _channel = MethodChannel("linkchat/pip");

  void Function(bool isInPip)? onPipModeChanged;
  void Function()? onPipHangup;

  bool get isSupported => Platform.isAndroid;

  Future<void> bind() async {
    if (!isSupported) return;
    _channel.setMethodCallHandler((call) async {
      switch (call.method) {
        case "onPipModeChanged":
          onPipModeChanged?.call(call.arguments == true);
          break;
        case "onPipHangup":
          onPipHangup?.call();
          break;
      }
    });
  }

  Future<void> setAutoEnterEnabled(bool enabled) async {
    if (!isSupported) return;
    try {
      await _channel.invokeMethod<void>("setAutoEnterEnabled", enabled);
    } catch (_) {}
  }

  Future<void> setSuppressed(bool suppressed) async {
    if (!isSupported) return;
    try {
      await _channel.invokeMethod<void>("setSuppressed", suppressed);
    } catch (_) {}
  }

  Future<bool> enter() async {
    if (!isSupported) return false;
    try {
      return await _channel.invokeMethod<bool>("enter") == true;
    } catch (_) {
      return false;
    }
  }

  Future<bool> isInPip() async {
    if (!isSupported) return false;
    try {
      return await _channel.invokeMethod<bool>("isInPip") == true;
    } catch (_) {
      return false;
    }
  }
}
