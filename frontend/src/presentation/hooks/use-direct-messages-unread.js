import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { listDirectConversationsUseCase } from "../composition/container.js";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:4000";

export function useDirectMessagesUnread(currentUser) {
  const [totalUnreadCount, setTotalUnreadCount] = useState(0);

  const refreshUnread = useCallback(async () => {
    const conversations = await listDirectConversationsUseCase.execute();
    const total = conversations.reduce(
      (sum, conversation) => sum + (conversation.unreadCount ?? 0),
      0,
    );
    setTotalUnreadCount(total);
    return total;
  }, []);

  useEffect(() => {
    if (!currentUser?.id) {
      setTotalUnreadCount(0);
      return undefined;
    }

    let isActive = true;

    refreshUnread().catch(() => {
      if (isActive) setTotalUnreadCount(0);
    });

    const socket = io(SOCKET_URL);

    socket.on("connect", () => {
      socket.emit("join_user", {
        userId: currentUser.id,
        username: currentUser.username,
        avatarUrl: currentUser.avatarUrl,
      });
    });

    socket.on("dm_unread_update", () => {
      refreshUnread().catch(() => {});
    });

    socket.on("receive_dm", () => {
      refreshUnread().catch(() => {});
    });

    return () => {
      isActive = false;
      socket.disconnect();
    };
  }, [currentUser?.avatarUrl, currentUser?.id, currentUser?.username, refreshUnread]);

  return totalUnreadCount;
}
