import "package:flutter/material.dart";

/// Navigator del MaterialApp. CallPipOverlay vive en `builder` (fuera del
/// Navigator), así que debe navegar con esta key y no con `Navigator.of(context)`.
class AppNavigator {
  AppNavigator._();

  static final GlobalKey<NavigatorState> key = GlobalKey<NavigatorState>();

  static NavigatorState? get state => key.currentState;

  static Future<T?>? push<T extends Object?>(Route<T> route) {
    final nav = state;
    if (nav == null) return null;
    return nav.push(route);
  }

  static bool get isConferenceOnTop {
    final nav = state;
    if (nav == null) return false;
    String? topName;
    nav.popUntil((route) {
      topName = route.settings.name;
      return true;
    });
    return topName == conferenceRouteName;
  }

  static const conferenceRouteName = "/voice-conference";
}
