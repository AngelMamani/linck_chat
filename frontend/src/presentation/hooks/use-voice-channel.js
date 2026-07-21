import { useCallback, useEffect, useRef, useState } from "react";
import { ChimeMeetingManager } from "../../infrastructure/chime/ChimeMeetingManager.js";
import {
  buildVoiceMeetingIdUseCase,
  voiceMeetingRepository,
  voicePresenceRepository,
} from "../composition/container.js";

export function useVoiceChannel({ serverId, channelId, currentUser }) {
  const [participants, setParticipants] = useState([]);
  const [error, setError] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [isJoined, setIsJoined] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const managerRef = useRef(null);
  const audioElementRef = useRef(null);
  const joinRequestRef = useRef(0);

  function resetVoiceState() {
    setParticipants([]);
    setIsMuted(false);
    setIsDeafened(false);
    setIsVideoEnabled(false);
    setIsScreenSharing(false);
  }

  function handleSessionEnded() {
    managerRef.current = null;
    setIsJoined(false);
    resetVoiceState();
  }

  useEffect(() => {
    const leaveQuickly = () => {
      managerRef.current?.leave().catch(() => {});
    };

    window.addEventListener("pagehide", leaveQuickly);
    window.addEventListener("beforeunload", leaveQuickly);

    return () => {
      window.removeEventListener("pagehide", leaveQuickly);
      window.removeEventListener("beforeunload", leaveQuickly);
      managerRef.current?.leave().catch(() => {});
      managerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isJoined) {
      resetVoiceState();
      setError("");
      return undefined;
    }

    // Si el canal cambia estando en llamada, salimos para no mezclar sesiones.
    const activeChannelId = managerRef.current?.channelId;
    if (activeChannelId && channelId && activeChannelId !== channelId) {
      leave().catch(() => {});
    }

    return undefined;
    // leave is stable enough via refs; channelId/isJoined drive the effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId, isJoined]);

  useEffect(() => {
    if (!isJoined || !managerRef.current || !audioElementRef.current) return;

    managerRef.current.bindAudioElement(audioElementRef.current);
  }, [isJoined]);

  async function join() {
    if (!channelId || !currentUser?.id || isConnecting || isJoined) return;

    const joinRequestId = joinRequestRef.current + 1;
    joinRequestRef.current = joinRequestId;

    setIsConnecting(true);
    setError("");

    if (managerRef.current) {
      await managerRef.current.leave().catch(() => {});
      managerRef.current = null;
    }

    const manager = new ChimeMeetingManager({
      serverId,
      channelId,
      externalMeetingId: buildVoiceMeetingIdUseCase.execute({ serverId, channelId }),
      currentUser,
      voiceMeetingRepository,
      voicePresenceRepository,
      onParticipantsChange: setParticipants,
      onLocalStateChange: ({
        isMuted: nextMuted,
        isDeafened: nextDeafened,
        isVideoEnabled: nextVideoEnabled,
        isScreenSharing: nextScreenSharing,
      }) => {
        setIsMuted(nextMuted);
        setIsDeafened(nextDeafened);
        setIsVideoEnabled(nextVideoEnabled);
        setIsScreenSharing(Boolean(nextScreenSharing));
      },
      onError: (message) => setError(message),
      onSessionEnded: handleSessionEnded,
    });

    managerRef.current = manager;

    try {
      await manager.join(audioElementRef.current);

      if (joinRequestRef.current !== joinRequestId) {
        await manager.leave().catch(() => {});
        return;
      }

      setIsJoined(true);
    } catch (currentError) {
      if (joinRequestRef.current === joinRequestId) {
        setError(currentError.message ?? "No se pudo unir al canal de voz.");
      }
    } finally {
      if (joinRequestRef.current === joinRequestId) {
        setIsConnecting(false);
      }
    }
  }

  async function leave() {
    joinRequestRef.current += 1;
    setIsConnecting(false);

    if (!managerRef.current) {
      setIsJoined(false);
      resetVoiceState();
      return;
    }

    await managerRef.current.leave().catch(() => {});
    managerRef.current = null;
    setIsJoined(false);
    resetVoiceState();
  }

  async function toggleMute() {
    if (!managerRef.current) return;
    await managerRef.current.toggleMute();
  }

  async function toggleDeafen() {
    if (!managerRef.current) return;
    await managerRef.current.toggleDeafen();
  }

  async function toggleVideo() {
    if (!managerRef.current) return;
    await managerRef.current.toggleVideo();
  }

  async function toggleScreenShare() {
    if (!managerRef.current) return;
    await managerRef.current.toggleScreenShare();
  }

  async function listMediaDevices() {
    if (!managerRef.current) {
      return {
        audioInputs: [],
        audioOutputs: [],
        videoInputs: [],
        selectedAudioInputId: "",
        selectedAudioOutputId: "",
        selectedVideoInputId: "",
      };
    }

    return managerRef.current.listMediaDevices();
  }

  async function switchAudioInput(deviceId) {
    if (!managerRef.current) return;
    await managerRef.current.switchAudioInput(deviceId);
  }

  async function switchAudioOutput(deviceId) {
    if (!managerRef.current) return;
    await managerRef.current.switchAudioOutput(deviceId);
  }

  async function switchVideoInput(deviceId) {
    if (!managerRef.current) return;
    await managerRef.current.switchVideoInput(deviceId);
  }

  const registerVideoElement = useCallback((attendeeId, videoElement) => {
    managerRef.current?.registerVideoElement(attendeeId, videoElement);
  }, []);

  const unregisterVideoElement = useCallback((attendeeId) => {
    managerRef.current?.unregisterVideoElement(attendeeId);
  }, []);

  const registerContentVideoElement = useCallback((attendeeId, videoElement) => {
    managerRef.current?.registerContentVideoElement(attendeeId, videoElement);
  }, []);

  const unregisterContentVideoElement = useCallback((attendeeId) => {
    managerRef.current?.unregisterContentVideoElement(attendeeId);
  }, []);

  return {
    participants,
    error,
    isConnecting,
    isJoined,
    isMuted,
    isDeafened,
    isVideoEnabled,
    isScreenSharing,
    audioElementRef,
    join,
    leave,
    toggleMute,
    toggleDeafen,
    toggleVideo,
    toggleScreenShare,
    listMediaDevices,
    switchAudioInput,
    switchAudioOutput,
    switchVideoInput,
    registerVideoElement,
    unregisterVideoElement,
    registerContentVideoElement,
    unregisterContentVideoElement,
  };
}
