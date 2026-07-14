import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../../domain/errors/app_exception.dart";
import "../composition/app_container.dart";
import "../state/session_controller.dart";
import "../theme/app_theme.dart";
import "../widgets/linkchat_logo.dart";

enum _AuthStep {
  login,
  register,
  verify,
  forgot,
  resetVerify,
  reset,
}

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  _AuthStep step = _AuthStep.login;
  final nameCtrl = TextEditingController();
  final usernameCtrl = TextEditingController();
  final emailCtrl = TextEditingController();
  final passwordCtrl = TextEditingController();
  final confirmCtrl = TextEditingController();
  final codeCtrl = TextEditingController();

  String? resetToken;
  String? info;
  String? error;
  bool loading = false;

  @override
  void dispose() {
    nameCtrl.dispose();
    usernameCtrl.dispose();
    emailCtrl.dispose();
    passwordCtrl.dispose();
    confirmCtrl.dispose();
    codeCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      loading = true;
      error = null;
    });

    final container = AppContainer.instance;
    final session = context.read<SessionController>();

    try {
      switch (step) {
        case _AuthStep.login:
          await session.login(
            email: emailCtrl.text,
            password: passwordCtrl.text,
          );
          break;
        case _AuthStep.register:
          final result = await container.authRepository.register(
            name: nameCtrl.text,
            username: usernameCtrl.text,
            email: emailCtrl.text,
            password: passwordCtrl.text,
          );
          if (result.token != null && result.user != null) {
            await session.completeAuth(
              nextUser: result.user!,
              token: result.token!,
            );
          } else {
            // Fallback: si el backend no devolvió token, pasar a login.
            setState(() {
              step = _AuthStep.login;
              info = result.message;
              emailCtrl.text = result.email;
            });
          }
          break;
        case _AuthStep.verify:
          final result = await container.authRepository.verifyEmail(
            email: emailCtrl.text,
            code: codeCtrl.text,
          );
          await session.completeAuth(nextUser: result.user, token: result.token);
          break;
        case _AuthStep.forgot:
          final result = await container.authRepository.forgotPassword(
            email: emailCtrl.text,
          );
          setState(() {
            info = result.message;
            if (result.requiresCode) {
              step = _AuthStep.resetVerify;
              codeCtrl.clear();
            }
          });
          break;
        case _AuthStep.resetVerify:
          final token = await container.authRepository.verifyResetCode(
            email: emailCtrl.text,
            code: codeCtrl.text,
          );
          setState(() {
            resetToken = token;
            step = _AuthStep.reset;
            info = "Código confirmado. Elige tu nueva contraseña.";
            passwordCtrl.clear();
            confirmCtrl.clear();
          });
          break;
        case _AuthStep.reset:
          if (passwordCtrl.text != confirmCtrl.text) {
            throw AppException("Las contraseñas no coinciden.");
          }
          if (resetToken == null) {
            throw AppException("Falta confirmar el código.");
          }
          final message = await container.authRepository.resetPassword(
            password: passwordCtrl.text,
            resetToken: resetToken!,
          );
          setState(() {
            step = _AuthStep.login;
            info = message;
            passwordCtrl.clear();
            confirmCtrl.clear();
            codeCtrl.clear();
            resetToken = null;
          });
          break;
      }
    } on AppException catch (e) {
      setState(() => error = e.message);
    } catch (e) {
      setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final title = switch (step) {
      _AuthStep.login => "Iniciar sesión",
      _AuthStep.register => "Crear cuenta",
      _AuthStep.verify => "Verificar correo",
      _AuthStep.forgot => "Recuperar contraseña",
      _AuthStep.resetVerify => "Código de recuperación",
      _AuthStep.reset => "Nueva contraseña",
    };

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: ListView(
              padding: const EdgeInsets.all(24),
              children: [
                const SizedBox(height: 24),
                const LinkChatLogo(size: 56),
                const SizedBox(height: 20),
                Text(
                  title,
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                ),
                const SizedBox(height: 8),
                Text(
                  "Conecta con tu comunidad en LinkChat",
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: context.mutedText,
                      ),
                ),
                const SizedBox(height: 24),
                if (info != null)
                  _Banner(text: info!, color: context.bannerInfoBg, fg: context.bannerInfoFg),
                if (error != null)
                  _Banner(text: error!, color: context.bannerErrorBg, fg: context.bannerErrorFg),
                if (step == _AuthStep.register) ...[
                  TextField(
                    controller: nameCtrl,
                    decoration: const InputDecoration(labelText: "Nombre"),
                    textInputAction: TextInputAction.next,
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: usernameCtrl,
                    decoration: const InputDecoration(labelText: "Username"),
                    textInputAction: TextInputAction.next,
                  ),
                  const SizedBox(height: 12),
                ],
                if (step == _AuthStep.login ||
                    step == _AuthStep.register ||
                    step == _AuthStep.forgot ||
                    step == _AuthStep.verify ||
                    step == _AuthStep.resetVerify)
                  TextField(
                    controller: emailCtrl,
                    decoration: const InputDecoration(labelText: "Correo electrónico"),
                    keyboardType: TextInputType.emailAddress,
                    enabled: step != _AuthStep.verify && step != _AuthStep.resetVerify
                        ? true
                        : true,
                  ),
                if (step == _AuthStep.verify || step == _AuthStep.resetVerify) ...[
                  const SizedBox(height: 12),
                  TextField(
                    controller: codeCtrl,
                    decoration: const InputDecoration(labelText: "Código de 6 dígitos"),
                    keyboardType: TextInputType.number,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      letterSpacing: 8,
                      fontSize: 22,
                      fontWeight: FontWeight.bold,
                      color: Theme.of(context).colorScheme.onSurface,
                    ),
                  ),
                ],
                if (step == _AuthStep.login ||
                    step == _AuthStep.register ||
                    step == _AuthStep.reset) ...[
                  const SizedBox(height: 12),
                  TextField(
                    controller: passwordCtrl,
                    decoration: const InputDecoration(labelText: "Contraseña"),
                    obscureText: true,
                  ),
                ],
                if (step == _AuthStep.register || step == _AuthStep.reset) ...[
                  const SizedBox(height: 12),
                  TextField(
                    controller: confirmCtrl,
                    decoration: const InputDecoration(labelText: "Confirmar contraseña"),
                    obscureText: true,
                  ),
                ],
                const SizedBox(height: 20),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: loading ? null : _submit,
                    child: loading
                        ? const SizedBox(
                            height: 22,
                            width: 22,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                          )
                        : Text(_ctaLabel),
                  ),
                ),
                const SizedBox(height: 12),
                ..._footerActions(),
              ],
            ),
          ),
        ),
      ),
    );
  }

  String get _ctaLabel => switch (step) {
        _AuthStep.login => "Entrar",
        _AuthStep.register => "Registrarme",
        _AuthStep.verify => "Verificar",
        _AuthStep.forgot => "Enviar código",
        _AuthStep.resetVerify => "Confirmar código",
        _AuthStep.reset => "Guardar contraseña",
      };

  List<Widget> _footerActions() {
    switch (step) {
      case _AuthStep.login:
        return [
          TextButton(
            onPressed: () => setState(() {
              step = _AuthStep.register;
              error = null;
              info = null;
            }),
            child: const Text("Crear una cuenta"),
          ),
          TextButton(
            onPressed: () => setState(() {
              step = _AuthStep.forgot;
              error = null;
              info = null;
            }),
            child: const Text("¿Olvidaste tu contraseña?"),
          ),
        ];
      case _AuthStep.register:
      case _AuthStep.forgot:
        return [
          TextButton(
            onPressed: () => setState(() {
              step = _AuthStep.login;
              error = null;
              info = null;
            }),
            child: const Text("Volver al login"),
          ),
        ];
      case _AuthStep.verify:
        return [
          TextButton(
            onPressed: loading
                ? null
                : () async {
                    setState(() => loading = true);
                    try {
                      final msg = await AppContainer.instance.authRepository
                          .resendVerification(email: emailCtrl.text);
                      setState(() => info = msg);
                    } on AppException catch (e) {
                      setState(() => error = e.message);
                    } finally {
                      setState(() => loading = false);
                    }
                  },
            child: const Text("Reenviar código"),
          ),
        ];
      default:
        return [
          TextButton(
            onPressed: () => setState(() {
              step = _AuthStep.login;
              error = null;
              info = null;
            }),
            child: const Text("Volver al login"),
          ),
        ];
    }
  }
}

class _Banner extends StatelessWidget {
  const _Banner({required this.text, required this.color, required this.fg});

  final String text;
  final Color color;
  final Color fg;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(text, style: TextStyle(color: fg)),
    );
  }
}
