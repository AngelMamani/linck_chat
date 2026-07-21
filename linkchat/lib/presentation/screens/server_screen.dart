import "dart:async";

import "package:flutter/material.dart";
import "package:flutter/services.dart";
import "package:provider/provider.dart";

import "../../domain/entities/server.dart";
import "../../domain/entities/voice.dart";
import "../../domain/errors/app_exception.dart";
import "../composition/app_container.dart";
import "../state/session_controller.dart";
import "../state/voice_session_controller.dart";
import "../theme/app_theme.dart";
import "../widgets/voice_widgets.dart";

class ServerScreen extends StatefulWidget {
  const ServerScreen({super.key, required this.server});

  final Server server;

  @override
  State<ServerScreen> createState() => _ServerScreenState();
}

class _ServerScreenState extends State<ServerScreen> {
  late Server server;
  List<Channel> channels = [];
  List<Member> members = [];
  List<VoiceChannel> voiceChannels = [];
  Channel? selected;
  List<ChatMessage> messages = [];
  final messageCtrl = TextEditingController();
  final scrollCtrl = ScrollController();
  bool loading = true;
  String? typingLabel;
  String? error;
  StreamSubscription<List<VoiceChannel>>? _voiceSub;

  @override
  void initState() {
    super.initState();
    server = widget.server;
    _bootstrap();
    _voiceSub = AppContainer.instance.voicePresenceRepository
        .watchChannels(server.id)
        .listen(
          (list) {
            if (!mounted) return;
            setState(() => voiceChannels = list);
          },
          onError: (Object e) {
            if (!mounted) return;
            setState(() => error = e.toString());
          },
        );
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final voice = context.read<VoiceSessionController>();
      if (voice.isJoined && voice.activeServerId == server.id) {
        voice.activeServer = server;
        voice.setCallScreenFocused(true);
      } else if (voice.isConnecting && voice.activeServerId == server.id) {
        voice.activeServer = server;
        voice.setCallScreenFocused(true);
      } else if (!voice.isJoined && !voice.isConnecting) {
        // Sala lista para unirse: el host Chime vive aquí.
        voice.setCallScreenFocused(true);
      }
    });
  }

  @override
  void dispose() {
    final voice = AppContainer.instance.voiceSession;
    // Si la llamada es de este servidor, al salir → burbuja Meet.
    if (!voice.isJoined && !voice.isConnecting) {
      voice.setCallScreenFocused(false);
    } else if (voice.activeServerId == server.id) {
      voice.setCallScreenFocused(false);
    }
    _voiceSub?.cancel();
    messageCtrl.dispose();
    scrollCtrl.dispose();
    AppContainer.instance.chatSocket.offAll();
    super.dispose();
  }

  Future<void> _bootstrap() async {
    final voice = AppContainer.instance.voiceSession;
    final alreadyInCall =
        (voice.isJoined || voice.isConnecting) &&
        voice.activeServerId == server.id;

    setState(() {
      // Volver desde burbuja: ir directo a UI de conferencia, sin spinner.
      loading = !alreadyInCall;
      error = null;
    });

    try {
      final container = AppContainer.instance;
      final loadedChannels =
          await container.channelRepository.listByServer(server.id);
      final loadedMembers =
          await container.memberRepository.listByServer(server.id);

      final Channel? next =
          loadedChannels.isNotEmpty ? loadedChannels.first : null;
      final history = next == null
          ? <ChatMessage>[]
          : await container.messageRepository.listByChannel(next.id);

      if (!mounted) return;
      setState(() {
        channels = loadedChannels;
        members = loadedMembers;
        selected = next;
        messages = history;
      });

      _bindSocket(next);
    } on AppException catch (e) {
      setState(() => error = e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> _bindSocket(Channel? channel) async {
    final session = context.read<SessionController>();
    final user = session.user;
    if (user == null) return;

    final socket = AppContainer.instance.chatSocket;
    await socket.connect();
    socket.offAll();
    socket.joinUser(
      userId: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl,
    );

    if (channel != null) {
      socket.joinChannel(
        channelId: channel.id,
        username: user.username,
        userId: user.id,
        avatarUrl: user.avatarUrl,
      );
    }

    socket.onReceiveMessage((message) {
      if (!mounted) return;
      if (selected != null && message.channelId == selected!.id) {
        setState(() => messages = [...messages, message]);
        _scrollToEnd();
      }
    });

    socket.onTypingUpdate((username, isTyping) {
      if (!mounted) return;
      if (username == user.username) return;
      setState(
        () => typingLabel = isTyping ? "$username está escribiendo…" : null,
      );
    });
  }

  Future<void> _selectChannel(Channel channel) async {
    setState(() {
      selected = channel;
      loading = true;
    });
    try {
      final history = await AppContainer.instance.messageRepository
          .listByChannel(channel.id);
      if (!mounted) return;
      setState(() => messages = history);
      _bindSocket(channel);
    } on AppException catch (e) {
      setState(() => error = e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  void _scrollToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!scrollCtrl.hasClients) return;
      scrollCtrl.animateTo(
        scrollCtrl.position.maxScrollExtent + 80,
        duration: const Duration(milliseconds: 200),
        curve: Curves.easeOut,
      );
    });
  }

  Future<void> _send() async {
    final text = messageCtrl.text.trim();
    final channel = selected;
    final user = context.read<SessionController>().user;
    if (text.isEmpty || channel == null || user == null) return;

    AppContainer.instance.chatSocket.sendChannelMessage(
      channelId: channel.id,
      username: user.username,
      message: text,
    );
    messageCtrl.clear();
    AppContainer.instance.chatSocket.typingStop(
      channelId: channel.id,
      username: user.username,
    );
  }

  Future<void> _createChannel() async {
    if (!server.isAdmin) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Solo owner/admin pueden crear canales.")),
      );
      return;
    }

    final nameCtrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text("Nuevo canal de texto"),
        content: TextField(
          controller: nameCtrl,
          decoration: const InputDecoration(labelText: "Nombre"),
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
      ),
    );

    if (ok != true || nameCtrl.text.trim().isEmpty) return;

    try {
      final channel = await AppContainer.instance.channelRepository.create(
        serverId: server.id,
        name: nameCtrl.text,
      );
      setState(() => channels = [...channels, channel]);
      await _selectChannel(channel);
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  Future<void> _createVoiceChannel() async {
    if (!server.isAdmin) return;
    final nameCtrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text("Nuevo canal de voz"),
        content: TextField(
          controller: nameCtrl,
          decoration: const InputDecoration(labelText: "Nombre"),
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
      ),
    );

    if (ok != true || nameCtrl.text.trim().isEmpty) return;
    if (!mounted) return;
    final user = context.read<SessionController>().user;
    if (user == null) return;

    try {
      await AppContainer.instance.voicePresenceRepository.createChannel(
        serverId: server.id,
        name: nameCtrl.text,
        user: user,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Canal de voz creado")),
      );
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  Future<void> _joinVoice(VoiceChannel channel) async {
    final user = context.read<SessionController>().user;
    final voice = context.read<VoiceSessionController>();
    if (user == null) return;
    Navigator.pop(context);

    try {
      await voice.join(
        serverId: server.id,
        serverName: server.name,
        channel: channel,
        user: user,
        server: server,
      );
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  Future<void> _createInvite() async {
    if (!server.isAdmin) return;
    try {
      final result =
          await AppContainer.instance.invitationRepository.create(server.id);
      if (!mounted) return;
      await Clipboard.setData(ClipboardData(text: result.code));
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Código copiado: ${result.code}")),
      );
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<SessionController>().user;
    final voice = context.watch<VoiceSessionController>();
    final inVideoCall = voice.isJoined || voice.isConnecting;
    final screenFullscreen =
        inVideoCall && (voice.hasScreenStage || voice.isScreenSharing);

    return Scaffold(
      backgroundColor: inVideoCall ? Colors.transparent : null,
      extendBodyBehindAppBar: inVideoCall,
      appBar: screenFullscreen || inVideoCall
          ? null
          : AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(server.name),
            if (selected != null)
              Text(
                "# ${selected!.name}",
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ],
        ),
        actions: [
          if (server.isAdmin)
            IconButton(
              tooltip: "Invitación",
              onPressed: _createInvite,
              icon: const Icon(Icons.link),
            ),
          if (server.isAdmin)
            IconButton(
              tooltip: "Nuevo canal",
              onPressed: _createChannel,
              icon: const Icon(Icons.add),
            ),
          IconButton(
            tooltip: "Miembros",
            onPressed: () {
              showModalBottomSheet(
                context: context,
                showDragHandle: true,
                builder: (_) => ListView(
                  children: [
                    const ListTile(title: Text("Miembros")),
                    ...members.map(
                      (m) => ListTile(
                        leading: CircleAvatar(
                          child: Text(
                            m.user.username.isNotEmpty
                                ? m.user.username[0].toUpperCase()
                                : "?",
                          ),
                        ),
                        title: Text(
                          m.user.name.isNotEmpty
                              ? m.user.name
                              : m.user.username,
                        ),
                        subtitle: Text("@${m.user.username} · ${m.role}"),
                      ),
                    ),
                  ],
                ),
              );
            },
            icon: const Icon(Icons.people_outline),
          ),
        ],
      ),
      drawer: Drawer(
        child: SafeArea(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              DrawerHeader(
                decoration: const BoxDecoration(color: AppTheme.teal),
                child: Align(
                  alignment: Alignment.bottomLeft,
                  child: Text(
                    server.name,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ),
              Expanded(
                child: ListView(
                  children: [
                    const Padding(
                      padding: EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                      child: Text(
                        "Canales de texto",
                        style: TextStyle(fontWeight: FontWeight.w700),
                      ),
                    ),
                    ...channels.map(
                      (c) => ListTile(
                        selected: selected?.id == c.id,
                        leading: const Icon(Icons.tag),
                        title: Text(c.name),
                        onTap: () {
                          Navigator.pop(context);
                          _selectChannel(c);
                        },
                      ),
                    ),
                    VoiceChannelsDrawerSection(
                      channels: voiceChannels,
                      canManage: server.isAdmin,
                      onCreate: _createVoiceChannel,
                      onJoin: _joinVoice,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
      body: Stack(
        children: [
          // Video lo pinta CallPipOverlay (WebView único). Aquí solo UI.
          if (inVideoCall) ...[
            Positioned(
              top: MediaQuery.paddingOf(context).top + 6,
              left: 8,
              right: 8,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Material(
                        color: Colors.black.withValues(alpha: 0.45),
                        shape: const CircleBorder(),
                        child: IconButton(
                          tooltip: "Minimizar",
                          onPressed: () => Navigator.maybePop(context),
                          icon: const Icon(Icons.keyboard_arrow_down_rounded,
                              color: Colors.white),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          voice.activeChannelName ?? "Videoconferencia",
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      Material(
                        color: Colors.black.withValues(alpha: 0.55),
                        borderRadius: BorderRadius.circular(999),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                          child: Text(
                            "${voice.participants.isEmpty ? 1 : voice.participants.length} en sala",
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Material(
                        color: Colors.black.withValues(alpha: 0.45),
                        shape: const CircleBorder(),
                        child: IconButton(
                          tooltip: "Canales",
                          onPressed: () => Scaffold.of(context).openDrawer(),
                          icon: const Icon(Icons.menu_rounded,
                              color: Colors.white),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  const VoiceParticipantsStrip(),
                ],
              ),
            ),
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (voice.error != null)
                    Container(
                      width: double.infinity,
                      margin: const EdgeInsets.fromLTRB(12, 0, 12, 8),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: context.bannerErrorBg,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: context.colors.error.withValues(alpha: 0.35),
                        ),
                      ),
                      child: Text(
                        voice.error!,
                        style: TextStyle(color: context.bannerErrorFg),
                      ),
                    ),
                  const VoiceConnectedBar(),
                ],
              ),
            ),
          ] else if (loading)
            const Center(child: CircularProgressIndicator())
          else
            Column(
              children: [
                if (error != null || voice.error != null)
                  Container(
                    width: double.infinity,
                    margin: const EdgeInsets.fromLTRB(12, 8, 12, 0),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: context.bannerErrorBg,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: context.colors.error.withValues(alpha: 0.35),
                      ),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            error ?? voice.error!,
                            style: TextStyle(color: context.bannerErrorFg),
                          ),
                        ),
                        TextButton(
                          onPressed: _bootstrap,
                          child: const Text("Reintentar"),
                        ),
                      ],
                    ),
                  ),
                if (typingLabel != null)
                  Padding(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: Text(
                        typingLabel!,
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                              color: context.mutedText,
                              fontStyle: FontStyle.italic,
                            ),
                      ),
                    ),
                  ),
                Expanded(
                  child: selected == null
                      ? Center(
                          child: Text(
                            "Crea o selecciona un canal.",
                            style: TextStyle(color: context.mutedText),
                          ),
                        )
                      : ListView.builder(
                          controller: scrollCtrl,
                          padding: const EdgeInsets.all(16),
                          itemCount: messages.length,
                          itemBuilder: (context, index) {
                            final msg = messages[index];
                            final mine = user != null &&
                                (msg.userId == user.id ||
                                    msg.username == user.username);
                            return Align(
                              alignment: mine
                                  ? Alignment.centerRight
                                  : Alignment.centerLeft,
                              child: Container(
                                margin: const EdgeInsets.only(bottom: 10),
                                padding: const EdgeInsets.fromLTRB(12, 10, 12, 8),
                                constraints: BoxConstraints(
                                  maxWidth:
                                      MediaQuery.of(context).size.width * 0.78,
                                ),
                                decoration: BoxDecoration(
                                  color: mine
                                      ? const Color(0xFF0F3D2E)
                                      : context.bubbleOther,
                                  borderRadius: BorderRadius.only(
                                    topLeft: const Radius.circular(16),
                                    topRight: const Radius.circular(16),
                                    bottomLeft:
                                        Radius.circular(mine ? 16 : 4),
                                    bottomRight:
                                        Radius.circular(mine ? 4 : 16),
                                  ),
                                  border: Border.all(
                                    color: mine
                                        ? const Color(0xFF57F287)
                                            .withValues(alpha: 0.25)
                                        : context.bubbleBorder,
                                  ),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      mine ? "Tú" : msg.username,
                                      style: TextStyle(
                                        fontWeight: FontWeight.w700,
                                        fontSize: 12,
                                        color: mine
                                            ? const Color(0xFF57F287)
                                            : context.colors.primary,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      msg.content,
                                      style: TextStyle(
                                        color: mine
                                            ? Colors.white
                                            : context.colors.onSurface,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Align(
                                      alignment: Alignment.centerRight,
                                      child: Text(
                                        () {
                                          final date = msg.createdAt?.toLocal();
                                          if (date == null) return "";
                                          final h = date.hour
                                              .toString()
                                              .padLeft(2, "0");
                                          final m = date.minute
                                              .toString()
                                              .padLeft(2, "0");
                                          return "$h:$m";
                                        }(),
                                        style: TextStyle(
                                          fontSize: 11,
                                          color: mine
                                              ? Colors.white70
                                              : context.mutedText,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
                ),
                SafeArea(
                  top: false,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
                    child: Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: messageCtrl,
                            enabled: selected != null,
                            decoration: InputDecoration(
                              hintText: selected == null
                                  ? "Sin canal"
                                  : "Mensaje en #${selected!.name}",
                            ),
                            onChanged: (value) {
                              final channel = selected;
                              final current = user;
                              if (channel == null || current == null) return;
                              if (value.trim().isEmpty) {
                                AppContainer.instance.chatSocket.typingStop(
                                  channelId: channel.id,
                                  username: current.username,
                                );
                              } else {
                                AppContainer.instance.chatSocket.typingStart(
                                  channelId: channel.id,
                                  username: current.username,
                                );
                              }
                            },
                            onSubmitted: (_) => _send(),
                          ),
                        ),
                        const SizedBox(width: 8),
                        IconButton.filled(
                          onPressed: selected == null ? null : _send,
                          icon: const Icon(Icons.send_rounded),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
        ],
      ),
    );
  }
}
