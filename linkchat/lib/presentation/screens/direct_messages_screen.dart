import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../../domain/entities/direct_message.dart";
import "../../domain/errors/app_exception.dart";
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
                  ? DirectConversation(
                      id: c.id,
                      peer: c.peer,
                      lastMessagePreview: c.lastMessagePreview,
                      lastMessageAt: c.lastMessageAt,
                      unreadCount: unread,
                    )
                  : c,
            )
            .toList();
      });
    });
  }

  Future<void> _load() async {
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final list = await AppContainer.instance.directMessageRepository.listConversations();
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
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text("Cancelar")),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text("Abrir")),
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
                  return ListTile(
                    leading: CircleAvatar(
                      backgroundColor: context.colors.primary.withValues(alpha: 0.18),
                      child: Text(
                        c.peer.username.isNotEmpty
                            ? c.peer.username[0].toUpperCase()
                            : "?",
                        style: TextStyle(color: context.colors.primary),
                      ),
                    ),
                    title: Text(c.peer.name.isNotEmpty ? c.peer.name : c.peer.username),
                    subtitle: Text(c.lastMessagePreview ?? "@${c.peer.username}"),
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
          if (messages.any((m) => m.id == message.id)) return;
          messages = [...messages, message];
        });
        _scrollToEnd();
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

  @override
  Widget build(BuildContext context) {
    final me = context.watch<SessionController>().user;
    final peer = widget.conversation.peer;

    return Scaffold(
      appBar: AppBar(
        title: Text(peer.name.isNotEmpty ? peer.name : peer.username),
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
                        alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
                        child: Container(
                          margin: const EdgeInsets.only(bottom: 10),
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                          decoration: BoxDecoration(
                            color: mine ? context.bubbleMine : context.bubbleOther,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: context.bubbleBorder),
                          ),
                          child: Text(
                            msg.content,
                            style: TextStyle(color: context.colors.onSurface),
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
                            decoration: const InputDecoration(hintText: "Escribe un mensaje"),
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
