import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../../domain/entities/server.dart";
import "../../domain/errors/app_exception.dart";
import "../composition/app_container.dart";
import "../state/session_controller.dart";
import "../theme/app_theme.dart";
import "direct_messages_screen.dart";
import "profile_screen.dart";
import "server_screen.dart";

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int tab = 0;
  List<Server> myServers = [];
  List<Server> publicServers = [];
  bool loading = true;
  String? error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final container = AppContainer.instance;
      final mine = await container.serverRepository.listMyServers();
      final pubs = await container.serverRepository.listPublicServers();
      if (!mounted) return;
      setState(() {
        myServers = mine;
        publicServers = pubs;
      });
    } on AppException catch (e) {
      setState(() => error = e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> _createServer() async {
    final nameCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    var visibility = "public";

    final created = await showDialog<bool>(
      context: context,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setLocal) {
            return AlertDialog(
              title: const Text("Crear servidor"),
              content: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextField(
                    controller: nameCtrl,
                    decoration: const InputDecoration(labelText: "Nombre"),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: descCtrl,
                    decoration: const InputDecoration(labelText: "Descripción"),
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    key: ValueKey(visibility),
                    initialValue: visibility,
                    items: const [
                      DropdownMenuItem(value: "public", child: Text("Público")),
                      DropdownMenuItem(value: "private", child: Text("Privado")),
                    ],
                    onChanged: (v) => setLocal(() => visibility = v ?? "public"),
                    decoration: const InputDecoration(labelText: "Visibilidad"),
                  ),
                ],
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(context, false),
                  child: const Text("Cancelar"),
                ),
                FilledButton(
                  onPressed: () => Navigator.pop(context, true),
                  child: const Text("Crear"),
                ),
              ],
            );
          },
        );
      },
    );

    if (created != true || nameCtrl.text.trim().isEmpty) return;

    try {
      final server = await AppContainer.instance.serverRepository.createServer(
        name: nameCtrl.text,
        description: descCtrl.text,
        visibility: visibility,
      );
      if (!mounted) return;
      await _load();
      if (!mounted) return;
      Navigator.of(context).push(
        MaterialPageRoute(builder: (_) => ServerScreen(server: server)),
      );
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  Future<void> _joinByCode() async {
    final codeCtrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text("Unirme con código"),
        content: TextField(
          controller: codeCtrl,
          decoration: const InputDecoration(labelText: "Código de invitación"),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text("Cancelar")),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text("Unirme")),
        ],
      ),
    );

    if (ok != true || codeCtrl.text.trim().isEmpty) return;

    try {
      var code = codeCtrl.text.trim();
      final match = RegExp(r"invite/([A-Za-z0-9_-]+)").firstMatch(code);
      if (match != null) code = match.group(1)!;

      final server = await AppContainer.instance.invitationRepository.joinByCode(code);
      await _load();
      if (!mounted) return;
      Navigator.of(context).push(
        MaterialPageRoute(builder: (_) => ServerScreen(server: server)),
      );
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  Future<void> _joinPublic(Server server) async {
    try {
      await AppContainer.instance.serverRepository.joinServer(server.id);
      await _load();
      if (!mounted) return;
      Navigator.of(context).push(
        MaterialPageRoute(builder: (_) => ServerScreen(server: server)),
      );
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final session = context.watch<SessionController>();
    final user = session.user!;

    return Scaffold(
      appBar: AppBar(
        title: Text(tab == 0 ? "Comunidades" : tab == 1 ? "Mensajes" : "Perfil"),
        actions: [
          if (tab == 0) ...[
            IconButton(
              tooltip: "Código",
              onPressed: _joinByCode,
              icon: const Icon(Icons.vpn_key_rounded),
            ),
            IconButton(
              tooltip: "Crear servidor",
              onPressed: _createServer,
              icon: const Icon(Icons.add_circle_outline),
            ),
          ],
        ],
      ),
      body: tab == 0
          ? _CommunitiesTab(
              loading: loading,
              error: error,
              myServers: myServers,
              publicServers: publicServers,
              onRefresh: _load,
              onOpen: (server) {
                Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => ServerScreen(server: server)),
                );
              },
              onJoinPublic: _joinPublic,
            )
          : tab == 1
              ? const DirectMessagesScreen()
              : ProfileScreen(user: user, onUpdated: _load),
      bottomNavigationBar: NavigationBar(
        selectedIndex: tab,
        onDestinationSelected: (i) => setState(() => tab = i),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.groups_outlined),
            selectedIcon: Icon(Icons.groups_rounded),
            label: "Home",
          ),
          NavigationDestination(
            icon: Icon(Icons.chat_bubble_outline),
            selectedIcon: Icon(Icons.chat_bubble),
            label: "DMs",
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person),
            label: "Perfil",
          ),
        ],
      ),
    );
  }
}

class _CommunitiesTab extends StatelessWidget {
  const _CommunitiesTab({
    required this.loading,
    required this.error,
    required this.myServers,
    required this.publicServers,
    required this.onRefresh,
    required this.onOpen,
    required this.onJoinPublic,
  });

  final bool loading;
  final String? error;
  final List<Server> myServers;
  final List<Server> publicServers;
  final Future<void> Function() onRefresh;
  final void Function(Server server) onOpen;
  final void Function(Server server) onJoinPublic;

  @override
  Widget build(BuildContext context) {
    if (loading) {
      return const Center(child: CircularProgressIndicator());
    }

    final myIds = myServers.map((s) => s.id).toSet();
    final discover = publicServers.where((s) => !myIds.contains(s.id)).toList();

    return RefreshIndicator(
      onRefresh: onRefresh,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (error != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(error!, style: TextStyle(color: context.bannerErrorFg)),
            ),
          Text(
            "Mis servidores",
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 8),
          if (myServers.isEmpty)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Text(
                  "Aún no perteneces a ningún servidor. Crea uno o únete con un código.",
                  style: TextStyle(color: context.mutedText),
                ),
              ),
            )
          else
            ...myServers.map(
              (server) => Card(
                child: ListTile(
                  leading: CircleAvatar(
                    backgroundColor: context.colors.primary.withValues(alpha: 0.18),
                    child: Text(
                      server.name.isNotEmpty ? server.name[0].toUpperCase() : "?",
                      style: TextStyle(
                        color: context.colors.primary,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                  title: Text(server.name),
                  subtitle: Text(
                    [
                      if (server.role != null) server.role!,
                      server.visibility,
                    ].join(" · "),
                  ),
                  trailing: Icon(Icons.chevron_right, color: context.mutedText),
                  onTap: () => onOpen(server),
                ),
              ),
            ),
          const SizedBox(height: 20),
          Text(
            "Descubrir públicos",
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 8),
          if (discover.isEmpty)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Text(
                  "No hay servidores públicos nuevos por ahora.",
                  style: TextStyle(color: context.mutedText),
                ),
              ),
            )
          else
            ...discover.map(
              (server) => Card(
                child: ListTile(
                  title: Text(server.name),
                  subtitle: Text(
                    server.description?.isNotEmpty == true
                        ? server.description!
                        : "Servidor público",
                  ),
                  trailing: FilledButton(
                    style: FilledButton.styleFrom(
                      minimumSize: const Size(88, 36),
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      visualDensity: VisualDensity.compact,
                    ),
                    onPressed: () => onJoinPublic(server),
                    child: const Text("Unirme"),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
