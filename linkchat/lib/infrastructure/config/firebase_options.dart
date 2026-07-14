import "package:firebase_core/firebase_core.dart" show FirebaseOptions;
import "package:flutter/foundation.dart"
    show defaultTargetPlatform, kIsWeb, TargetPlatform;

/// Opciones Firebase (mismo proyecto que el frontend web).
class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) return web;
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        return ios;
      default:
        return web;
    }
  }

  static const FirebaseOptions web = FirebaseOptions(
    apiKey: "AIzaSyDLSW5L4VS-QPvlVRCJu2CMePQ1UED9KDA",
    appId: "1:801606678580:web:d8f383616d13913cfc3261",
    messagingSenderId: "801606678580",
    projectId: "linkchat-7ea1d",
    authDomain: "linkchat-7ea1d.firebaseapp.com",
    storageBucket: "linkchat-7ea1d.firebasestorage.app",
  );

  /// Usa la misma app web del proyecto hasta registrar apps nativas en Firebase Console.
  static const FirebaseOptions android = web;
  static const FirebaseOptions ios = web;
}
