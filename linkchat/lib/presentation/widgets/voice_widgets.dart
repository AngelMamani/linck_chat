import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../../domain/entities/voice.dart";
import "../../infrastructure/config/media_url.dart";
import "../state/session_controller.dart";
import "../state/voice_session_controller.dart";
import "../theme/app_theme.dart";

/// El WebView de Chime vive en [CallPipOverlay] (host único estable).
class ChimeAudioHost extends StatelessWidget {
  const ChimeAudioHost({super.key});

  @override
  Widget build(BuildContext context) => const SizedBox.shrink();
}

/// Lista de usuarios conectados (arriba en la conferencia).
class VoiceParticipantsStrip extends StatelessWidget {
  const VoiceParticipantsStrip({super.key});

  @override
  Widget build(BuildContext context) {
    final voice = context.watch<VoiceSessionController>();
    if (!voice.isJoined && !voice.isConnecting) return const SizedBox.shrink();
    final people = voice.participants;

    return Material(
      color: Colors.black.withValues(alpha: 0.55),
      borderRadius: BorderRadius.circular(16),
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.fromLTRB(10, 8, 10, 8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              people.isEmpty
                  ? "Conectados"
                  : "Conectados (${people.length})",
              style: const TextStyle(
                color: Color(0xFFE8EAED),
                fontSize: 11,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 8),
            if (people.isEmpty)
              const Text(
                "Esperando usuarios…",
                style: TextStyle(color: Color(0xFFB5BAC1), fontSize: 12),
              )
            else
              SizedBox(
                height: 64,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: people.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 10),
                  itemBuilder: (context, index) {
                    final p = people[index];
                    final label = p.username.trim().isNotEmpty
                        ? p.username.trim()
                        : ((p.name != null && p.name!.trim().isNotEmpty)
                            ? p.name!.trim()
                            : "usuario");
                    final initial =
                        label.isNotEmpty ? label[0].toUpperCase() : "?";
                    return SizedBox(
                      width: 56,
                      child: Column(
                        children: [
                          Stack(
                            clipBehavior: Clip.none,
                            children: [
                              CircleAvatar(
                                radius: 18,
                                backgroundColor: p.isLocal
                                    ? const Color(0xFF23A559)
                                        .withValues(alpha: 0.25)
                                    : const Color(0xFF2B2D31),
                                backgroundImage: resolveMediaUrl(p.avatarUrl) != null
                                    ? NetworkImage(resolveMediaUrl(p.avatarUrl)!)
                                    : null,
                                child: resolveMediaUrl(p.avatarUrl) == null
                                    ? Text(
                                        initial,
                                        style: TextStyle(
                                          color: p.isLocal
                                              ? const Color(0xFF23A559)
                                              : const Color(0xFFF2F3F5),
                                          fontWeight: FontWeight.w800,
                                        ),
                                      )
                                    : null,
                              ),
                              if (p.isMuted || p.isDeafened)
                                Positioned(
                                  right: -2,
                                  bottom: -2,
                                  child: Container(
                                    padding: const EdgeInsets.all(2),
                                    decoration: const BoxDecoration(
                                      color: Color(0xFFF23F43),
                                      shape: BoxShape.circle,
                                    ),
                                    child: Icon(
                                      p.isDeafened
                                          ? Icons.headset_off
                                          : Icons.mic_off,
                                      size: 10,
                                      color: Colors.white,
                                    ),
                                  ),
                                ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            p.isLocal ? "Tú" : "@$label",
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: p.isLocal
                                  ? const Color(0xFF23A559)
                                  : const Color(0xFFB5BAC1),
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// Barra compacta estilo Discord bajo la sala de video.
class VoiceConnectedBar extends StatelessWidget {
  const VoiceConnectedBar({super.key});

  @override
  Widget build(BuildContext context) {
    final voice = context.watch<VoiceSessionController>();
    final user = context.watch<SessionController>().user;
    if (!voice.isJoined && !voice.isConnecting) return const SizedBox.shrink();

    final channel = voice.activeChannelName ?? "Canal";
    final server = voice.activeServerName ?? "Servidor";

    return Material(
      color: const Color(0xFF111214),
      child: SafeArea(
        top: false,
        child: Container(
          padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
          decoration: const BoxDecoration(
            border: Border(top: BorderSide(color: Color(0xFF1E1F22))),
          ),
          child: Row(
            children: [
              Container(
                width: 10,
                height: 10,
                margin: const EdgeInsets.only(right: 8),
                decoration: BoxDecoration(
                  color: voice.isConnecting
                      ? Colors.amber
                      : const Color(0xFF23A559),
                  shape: BoxShape.circle,
                ),
              ),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      voice.isConnecting ? "Conectando…" : "En videoconferencia",
                      style: TextStyle(
                        color: voice.isConnecting
                            ? Colors.amber.shade200
                            : const Color(0xFF23A559),
                        fontWeight: FontWeight.w800,
                        fontSize: 11,
                      ),
                    ),
                    Text(
                      "$channel / $server",
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Color(0xFFF2F3F5),
                        fontWeight: FontWeight.w600,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                tooltip: voice.isMuted ? "Activar mic" : "Silenciar",
                visualDensity: VisualDensity.compact,
                onPressed: user == null || voice.isConnecting
                    ? null
                    : () => voice.toggleMute(user),
                icon: Icon(
                  voice.isMuted ? Icons.mic_off_rounded : Icons.mic_rounded,
                  color: voice.isMuted
                      ? const Color(0xFFF23F43)
                      : const Color(0xFFB5BAC1),
                ),
              ),
              IconButton(
                tooltip: voice.isVideoEnabled ? "Apagar cámara" : "Encender cámara",
                visualDensity: VisualDensity.compact,
                onPressed: user == null || voice.isConnecting
                    ? null
                    : () => voice.toggleCamera(user),
                icon: Icon(
                  voice.isVideoEnabled
                      ? Icons.videocam_rounded
                      : Icons.videocam_off_rounded,
                  color: voice.isVideoEnabled
                      ? const Color(0xFF23A559)
                      : const Color(0xFFF23F43),
                ),
              ),
              IconButton(
                tooltip: "Cambiar cámara",
                visualDensity: VisualDensity.compact,
                onPressed: user == null ||
                        voice.isConnecting ||
                        !voice.isVideoEnabled
                    ? null
                    : () => voice.switchCamera(),
                icon: Icon(
                  Icons.cameraswitch_rounded,
                  color: voice.isVideoEnabled
                      ? const Color(0xFFB5BAC1)
                      : const Color(0xFF4E5058),
                ),
              ),
              IconButton(
                tooltip: voice.isScreenSharing
                    ? "Dejar de compartir pantalla"
                    : "Compartir pantalla completa",
                visualDensity: VisualDensity.compact,
                onPressed: user == null || voice.isConnecting
                    ? null
                    : () => voice.toggleScreenShare(user),
                icon: Icon(
                  voice.isScreenSharing
                      ? Icons.stop_screen_share_rounded
                      : Icons.screen_share_rounded,
                  color: voice.isScreenSharing
                      ? const Color(0xFF23A559)
                      : const Color(0xFFB5BAC1),
                ),
              ),
              IconButton(
                tooltip: voice.isDeafened ? "Activar audio" : "Ensordecer",
                visualDensity: VisualDensity.compact,
                onPressed: user == null || voice.isConnecting
                    ? null
                    : () => voice.toggleDeafen(user),
                icon: Icon(
                  voice.isDeafened
                      ? Icons.headset_off_rounded
                      : Icons.headset_rounded,
                  color: voice.isDeafened
                      ? const Color(0xFFF23F43)
                      : const Color(0xFFB5BAC1),
                ),
              ),
              IconButton(
                tooltip: "Desconectar",
                visualDensity: VisualDensity.compact,
                onPressed: voice.isConnecting ? null : () => voice.leave(),
                icon: const Icon(
                  Icons.phone_disabled_rounded,
                  color: Color(0xFFF23F43),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class VoiceChannelsDrawerSection extends StatelessWidget {
  const VoiceChannelsDrawerSection({
    super.key,
    required this.channels,
    required this.onJoin,
    required this.onCreate,
    this.canManage = false,
  });

  final List<VoiceChannel> channels;
  final void Function(VoiceChannel channel) onJoin;
  final VoidCallback onCreate;
  final bool canManage;

  @override
  Widget build(BuildContext context) {
    final voice = context.watch<VoiceSessionController>();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 4, 4),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  "VIDEOCONFERENCIA",
                  style: TextStyle(
                    color: context.mutedText,
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.6,
                  ),
                ),
              ),
              if (canManage)
                IconButton(
                  tooltip: "Crear sala",
                  onPressed: onCreate,
                  visualDensity: VisualDensity.compact,
                  icon: Icon(Icons.add, size: 18, color: context.mutedText),
                ),
            ],
          ),
        ),
        if (channels.isEmpty)
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
            child: Text(
              "Crea una sala para iniciar videollamada con tu comunidad.",
              style: TextStyle(color: context.mutedText, fontSize: 13),
            ),
          )
        else
          ...channels.map((channel) {
            final joinedHere = voice.activeChannelId == channel.id &&
                (voice.isJoined || voice.isConnecting);
            final people = joinedHere ? voice.participants : const <VoiceParticipant>[];

            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                ListTile(
                  dense: true,
                  selected: joinedHere,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 12),
                  leading: Icon(
                    Icons.videocam_rounded,
                    size: 20,
                    color: joinedHere
                        ? const Color(0xFF23A559)
                        : context.mutedText,
                  ),
                  title: Text(
                    channel.name,
                    style: TextStyle(
                      fontWeight: FontWeight.w600,
                      color: joinedHere
                          ? const Color(0xFF23A559)
                          : context.colors.onSurface,
                    ),
                  ),
                  subtitle: Text(joinedHere ? "En llamada" : "Unirse a la sala"),
                  onTap: () => onJoin(channel),
                ),
                ...people.map(
                  (p) => Padding(
                    padding: const EdgeInsets.only(left: 28, right: 8),
                    child: ListTile(
                      dense: true,
                      visualDensity: VisualDensity.compact,
                      leading: CircleAvatar(
                        radius: 12,
                        backgroundColor:
                            context.colors.primary.withValues(alpha: 0.2),
                        child: Text(
                          (p.username.isNotEmpty ? p.username[0] : "?")
                              .toUpperCase(),
                          style: TextStyle(
                            fontSize: 11,
                            color: context.colors.primary,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                      title: Text(
                        p.username.trim().isNotEmpty
                            ? "@${p.username.trim()}"
                            : (p.name?.trim().isNotEmpty == true
                                ? p.name!.trim()
                                : "usuario"),
                        style: const TextStyle(fontSize: 13),
                      ),
                      trailing: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (p.isMuted)
                            const Icon(Icons.mic_off, size: 14, color: Color(0xFFF23F43)),
                          if (p.isDeafened) ...[
                            const SizedBox(width: 4),
                            const Icon(Icons.headset_off, size: 14, color: Color(0xFFF23F43)),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            );
          }),
      ],
    );
  }
}
