import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../../domain/entities/direct_message.dart";
import "../../domain/errors/app_exception.dart";
import "../../infrastructure/config/media_url.dart";
import "../composition/app_container.dart";
import "../state/session_controller.dart";
import "../theme/app_theme.dart";

class DirectMessagesScreen extends StatefulWidget {
  const DirectMessagesScreen({super.key});

  @override
  State<DirectMessagesScreen> createState() => _DirectMessagesScreenState();
}

class _DirectMessagesScreenState extends State<DirectMessagesScreen> {
  List<DirectConversation> conversations = [];
  bool loading = true;
  String? error;

  @override
  void initState() {
    super.initState();
    _load();
    _bindUnreadSocket();
  }

  Future<void> _bindUnreadSocket() async {
    final socket = AppContainer.instance.chatSocket;
    await socket.connect();
    socket.onDmUnread((conversationId, unread) {
      if (!mounted) return;
      setState(() {
        conversations = conversations
            .map(
              (c) => c.id == conversationId
                  ? c.copyWith(unreadCount: unread)
                  : c,
            )
            .toList();
      });
    });
    socket.onDmStatusUpdate((update) {
      if (!mounted) return;
      final conversationId = (update["conversationId"] ?? "").toString();
      final nextStatus = (update["status"] ?? "").toString();
      if (conversationId.isEmpty || nextStatus.isEmpty) return;

      setState(() {
        conversations = conversations.map((c) {
          if (c.id != conversationId) return c;
          final current = statusRank[c.lastMessageStatus ?? "sent"] ?? 0;
          final next = statusRank[nextStatus] ?? 0;
          if (next <= current) return c;
          return c.copyWith(lastMessageStatus: nextStatus);
        }).toList();
      });
    });
  }

  Future<void> _load() async {
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final list =
          await AppContainer.instance.directMessageRepository.listConversations();
      if (!mounted) return;
      setState(() => conversations = list);
    } on AppException catch (e) {
      setState(() => error = e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> _startDm() async {
    final userIdCtrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text("Nuevo mensaje directo"),
        content: TextField(
          controller: userIdCtrl,
          decoration: const InputDecoration(
            labelText: "ID del usuario",
            hintText: "Pega el id del usuario destino",
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text("Cancelar"),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text("Abrir"),
          ),
        ],
      ),
    );

    if (ok != true || userIdCtrl.text.trim().isEmpty) return;

    try {
      final conversation = await AppContainer.instance.directMessageRepository
          .openConversation(userIdCtrl.text.trim());
      await _load();
      if (!mounted) return;
      await Navigator.of(context).push(
        MaterialPageRoute(
          builder: (_) => DmThreadScreen(conversation: conversation),
        ),
      );
      await _load();
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final me = context.watch<SessionController>().user;
    if (loading) return const Center(child: CircularProgressIndicator());

    return Scaffold(
      floatingActionButton: FloatingActionButton(
        onPressed: _startDm,
        child: const Icon(Icons.edit),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: conversations.isEmpty
            ? ListView(
                children: [
                  if (error != null)
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Text(error!, style: TextStyle(color: context.bannerErrorFg)),
                    ),
                  const SizedBox(height: 120),
                  Center(
                    child: Text(
                      "No tienes conversaciones aún.",
                      style: TextStyle(color: context.mutedText),
                    ),
                  ),
                ],
              )
            : ListView.builder(
                itemCount: conversations.length,
                itemBuilder: (context, index) {
                  final c = conversations[index];
                  final avatar = resolveMediaUrl(c.peer.avatarUrl);
                  final lastIsMine =
                      me != null && c.lastSenderId != null && c.lastSenderId == me.id;

                  return ListTile(
                    leading: CircleAvatar(
                      backgroundColor:
                          context.colors.primary.withValues(alpha: 0.18),
                      backgroundImage:
                          avatar != null ? NetworkImage(avatar) : null,
                      child: avatar == null
                          ? Text(
                              c.peer.username.isNotEmpty
                                  ? c.peer.username[0].toUpperCase()
                                  : "?",
                              style: TextStyle(color: context.colors.primary),
                            )
                          : null,
                    ),
                    title: Text(
                      c.peer.name.isNotEmpty ? c.peer.name : c.peer.username,
                    ),
                    subtitle: Row(
                      children: [
                        if (lastIsMine) ...[
                          MessageStatusTicks(
                            status: c.lastMessageStatus ?? "sent",
                            compact: true,
                          ),
                          const SizedBox(width: 4),
                        ],
                        Expanded(
                          child: Text(
                            c.lastMessagePreview ?? "@${c.peer.username}",
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                    trailing: c.unreadCount > 0
                        ? CircleAvatar(
                            radius: 12,
                            backgroundColor: context.colors.primary,
                            child: Text(
                              "${c.unreadCount}",
                              style: TextStyle(
                                color: context.colors.onPrimary,
                                fontSize: 11,
                              ),
                            ),
                          )
                        : null,
                    onTap: () async {
                      await Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => DmThreadScreen(conversation: c),
                        ),
                      );
                      await _load();
                    },
                  );
                },
              ),
      ),
    );
  }
}

class MessageStatusTicks extends StatelessWidget {
  const MessageStatusTicks({
    super.key,
    required this.status,
    this.compact = false,
    this.onDark = false,
  });

  final String status;
  final bool compact;
  final bool onDark;

  @override
  Widget build(BuildContext context) {
    final size = compact ? 14.0 : 16.0;
    if (status == "seen") {
      return Icon(Icons.done_all, size: size, color: const Color(0xFF57F287));
    }
    if (status == "delivered") {
      return Icon(
        Icons.done_all,
        size: size,
        color: onDark ? Colors.white70 : context.mutedText,
      );
    }
    return Icon(
      Icons.done,
      size: size,
      color: onDark ? Colors.white54 : context.mutedText,
    );
  }
}

class DmThreadScreen extends StatefulWidget {
  const DmThreadScreen({super.key, required this.conversation});

  final DirectConversation conversation;

  @override
  State<DmThreadScreen> createState() => _DmThreadScreenState();
}

class _DmThreadScreenState extends State<DmThreadScreen> {
  List<DirectMessage> messages = [];
  final messageCtrl = TextEditingController();
  final scrollCtrl = ScrollController();
  bool loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    AppContainer.instance.chatSocket.leaveDm(widget.conversation.id);
    messageCtrl.dispose();
    scrollCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => loading = true);
    try {
      final list = await AppContainer.instance.directMessageRepository
          .listMessages(widget.conversation.id);
      if (!mounted) return;

      final socket = AppContainer.instance.chatSocket;
      final user = context.read<SessionController>().user;
      await socket.connect();
      if (user != null) {
        socket.joinUser(
          userId: user.id,
          username: user.username,
          avatarUrl: user.avatarUrl,
        );
      }
      socket.joinDm(widget.conversation.id);
      socket.onReceiveDm((message) {
        if (!mounted) return;
        if (message.conversationId != widget.conversation.id) return;
        setState(() {
          final index = messages.indexWhere((m) => m.id == message.id);
          if (index >= 0) {
            messages = [...messages]..[index] = message;
            return;
          }
          messages = [...messages, message];
        });
        _scrollToEnd();
      });
      socket.onDmStatusUpdate((update) {
        if (!mounted) return;
        final id = (update["id"] ?? update["_id"] ?? "").toString();
        if (id.isEmpty) return;
        setState(() {
          messages = messages
              .map((m) => m.id == id ? m.applyStatusUpdate(update) : m)
              .toList();
        });
      });

      if (!mounted) return;
      setState(() => messages = list);
      _scrollToEnd();
    } on AppException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  void _scrollToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!scrollCtrl.hasClients) return;
      scrollCtrl.jumpTo(scrollCtrl.position.maxScrollExtent + 60);
    });
  }

  void _send() {
    final text = messageCtrl.text.trim();
    if (text.isEmpty) return;
    AppContainer.instance.chatSocket.sendDm(
      conversationId: widget.conversation.id,
      content: text,
    );
    messageCtrl.clear();
  }

  String _formatTime(DateTime? date) {
    if (date == null) return "";
    final local = date.toLocal();
    final h = local.hour.toString().padLeft(2, "0");
    final m = local.minute.toString().padLeft(2, "0");
    return "$h:$m";
  }

  @override
  Widget build(BuildContext context) {
    final me = context.watch<SessionController>().user;
    final peer = widget.conversation.peer;
    final peerAvatar = resolveMediaUrl(peer.avatarUrl);

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            CircleAvatar(
              radius: 16,
              backgroundColor: context.colors.primary.withValues(alpha: 0.18),
              backgroundImage:
                  peerAvatar != null ? NetworkImage(peerAvatar) : null,
              child: peerAvatar == null
                  ? Text(
                      peer.username.isNotEmpty
                          ? peer.username[0].toUpperCase()
                          : "?",
                    )
                  : null,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                peer.name.isNotEmpty ? peer.name : peer.username,
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
      ),
      body: loading
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                Expanded(
                  child: ListView.builder(
                    controller: scrollCtrl,
                    padding: const EdgeInsets.all(16),
                    itemCount: messages.length,
                    itemBuilder: (context, index) {
                      final msg = messages[index];
                      if (msg.deletedForEveryone) {
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: Text(
                            "Mensaje eliminado",
                            style: TextStyle(
                              fontStyle: FontStyle.italic,
                              color: context.mutedText,
                            ),
                          ),
                        );
                      }
                      final mine = me != null && msg.senderId == me.id;
                      return Align(
                        alignment:
                            mine ? Alignment.centerRight : Alignment.centerLeft,
                        child: Container(
                          constraints: BoxConstraints(
                            maxWidth: MediaQuery.of(context).size.width * 0.78,
                          ),
                          margin: const EdgeInsets.only(bottom: 10),
                          padding: const EdgeInsets.fromLTRB(12, 10, 12, 8),
                          decoration: BoxDecoration(
                            color: mine
                                ? const Color(0xFF0F3D2E)
                                : context.bubbleOther,
                            borderRadius: BorderRadius.only(
                              topLeft: const Radius.circular(16),
                              topRight: const Radius.circular(16),
                              bottomLeft: Radius.circular(mine ? 16 : 4),
                              bottomRight: Radius.circular(mine ? 4 : 16),
                            ),
                            border: Border.all(
                              color: mine
                                  ? const Color(0xFF57F287).withValues(alpha: 0.25)
                                  : context.bubbleBorder,
                            ),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                msg.content,
                                style: TextStyle(
                                  color: mine
                                      ? Colors.white
                                      : context.colors.onSurface,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    _formatTime(msg.createdAt),
                                    style: TextStyle(
                                      fontSize: 11,
                                      color: mine
                                          ? Colors.white70
                                          : context.mutedText,
                                    ),
                                  ),
                                  if (mine) ...[
                                    const SizedBox(width: 4),
                                    MessageStatusTicks(
                                      status: msg.status,
                                      onDark: true,
                                    ),
                                  ],
                                ],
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
                            decoration: const InputDecoration(
                              hintText: "Escribe un mensaje",
                            ),
                            onSubmitted: (_) => _send(),
                          ),
                        ),
                        const SizedBox(width: 8),
                        IconButton.filled(
                          onPressed: _send,
                          icon: const Icon(Icons.send_rounded),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
    );
  }
}
