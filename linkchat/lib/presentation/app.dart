import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "navigation/app_navigator.dart";
import "screens/auth_screen.dart";
import "screens/home_shell.dart";
import "state/session_controller.dart";
import "theme/app_theme.dart";
import "widgets/call_pip_overlay.dart";
import "widgets/linkchat_logo.dart";

class LinkChatApp extends StatelessWidget {
  const LinkChatApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: "LinkChat",
      navigatorKey: AppNavigator.key,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: ThemeMode.system,
      builder: (context, child) {
        return CallPipOverlay(child: child ?? const SizedBox.shrink());
      },
      home: const _RootGate(),
    );
  }
}

class _RootGate extends StatelessWidget {
  const _RootGate();

  @override
  Widget build(BuildContext context) {
    final session = context.watch<SessionController>();

    if (session.isBootstrapping) {
      return const Scaffold(
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              LinkChatLogo(),
              SizedBox(height: 24),
              CircularProgressIndicator(),
              SizedBox(height: 12),
              Text("Conectando con LinkChat…"),
            ],
          ),
        ),
      );
    }

    if (!session.isAuthenticated) {
      return const AuthScreen();
    }

    return const HomeShell();
  }
}
