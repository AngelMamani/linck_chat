import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../../domain/entities/user.dart";
import "../../domain/errors/app_exception.dart";
import "../composition/app_container.dart";
import "../state/session_controller.dart";
import "../theme/app_theme.dart";

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key, required this.user, this.onUpdated});

  final User user;
  final Future<void> Function()? onUpdated;

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  late final TextEditingController nameCtrl;
  late final TextEditingController usernameCtrl;
  late final TextEditingController emailCtrl;
  bool saving = false;

  @override
  void initState() {
    super.initState();
    nameCtrl = TextEditingController(text: widget.user.name);
    usernameCtrl = TextEditingController(text: widget.user.username);
    emailCtrl = TextEditingController(text: widget.user.email);
  }

  @override
  void dispose() {
    nameCtrl.dispose();
    usernameCtrl.dispose();
    emailCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() => saving = true);
    try {
      final updated = await AppContainer.instance.userProfileRepository.updateProfile(
        name: nameCtrl.text,
        username: usernameCtrl.text,
        email: emailCtrl.text,
      );
      if (!mounted) return;
      await context.read<SessionController>().refreshUser(updated);
      await widget.onUpdated?.call();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Perfil actualizado")),
      );
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    } finally {
      if (mounted) setState(() => saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<SessionController>().user ?? widget.user;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Center(
          child: CircleAvatar(
            radius: 40,
            child: Text(
              user.username.isNotEmpty ? user.username[0].toUpperCase() : "?",
              style: const TextStyle(fontSize: 28),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Center(child: Text("@${user.username}")),
        const SizedBox(height: 24),
        TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: "Nombre")),
        const SizedBox(height: 12),
        TextField(
          controller: usernameCtrl,
          decoration: const InputDecoration(labelText: "Username"),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: emailCtrl,
          decoration: const InputDecoration(labelText: "Email"),
          keyboardType: TextInputType.emailAddress,
        ),
        const SizedBox(height: 20),
        SizedBox(
          width: double.infinity,
          child: FilledButton(
            onPressed: saving ? null : _save,
            child: saving
                ? const SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                  )
                : const Text("Guardar cambios"),
          ),
        ),
        const SizedBox(height: 12),
        SizedBox(
          width: double.infinity,
          child: OutlinedButton.icon(
            onPressed: () => context.read<SessionController>().logout(),
            icon: const Icon(Icons.logout),
            label: const Text("Cerrar sesión"),
          ),
        ),
        const SizedBox(height: 24),
        Text(
          "ID: ${user.id}",
          style: Theme.of(context).textTheme.bodySmall?.copyWith(color: context.mutedText),
        ),
        const SizedBox(height: 4),
        Text(
          "Copia tu ID para que otros te escriban por DM.",
          style: Theme.of(context).textTheme.bodySmall?.copyWith(color: context.mutedText),
        ),
      ],
    );
  }
}
