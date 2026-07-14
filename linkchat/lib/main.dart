import "package:firebase_core/firebase_core.dart";
import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "infrastructure/config/firebase_options.dart";
import "presentation/app.dart";
import "presentation/composition/app_container.dart";
import "presentation/state/session_controller.dart";
import "presentation/state/voice_session_controller.dart";

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);

  final container = AppContainer.instance;
  await container.voiceSession.ensureWebView();

  final session = SessionController(container);
  await session.bootstrap();

  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider.value(value: session),
        ChangeNotifierProvider<VoiceSessionController>.value(
          value: container.voiceSession,
        ),
      ],
      child: const LinkChatApp(),
    ),
  );
}
