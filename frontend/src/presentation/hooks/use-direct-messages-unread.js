import { useCallback, useEffect, useState } from "react";
import { listDirectConversationsUseCase } from "../composition/container.js";
import { appSocketHub } from "../../infrastructure/socket/appSocket.js";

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

    const socket = appSocketHub.acquire(currentUser);

    const onUnread = () => {
      refreshUnread().catch(() => {});
    };

    socket.on("dm_unread_update", onUnread);
    socket.on("receive_dm", onUnread);

    return () => {
      isActive = false;
      socket.off("dm_unread_update", onUnread);
      socket.off("receive_dm", onUnread);
      appSocketHub.release();
    };
  }, [currentUser, refreshUnread]);

  return totalUnreadCount;
}
