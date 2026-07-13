import { IDirectMessageRepository } from "../../../../domain/ports/IDirectMessageRepository.js";
import DirectMessage from "../models/DirectMessage.js";

const STATUS_RANK = {
  sent: 1,
  delivered: 2,
  seen: 3,
};

export class MongooseDirectMessageRepository extends IDirectMessageRepository {
  async findByConversationId(conversationId, limit = 50, viewerUserId = null) {
    const filter = { conversationId };

    if (viewerUserId) {
      filter.deletedFor = { $ne: viewerUserId };
    }

    const messages = await DirectMessage.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("senderId", "name username avatarUrl status");

    return messages.reverse();
  }

  async findById(messageId) {
    return DirectMessage.findById(messageId).populate(
      "senderId",
      "name username avatarUrl status",
    );
  }

  async create(messageData) {
    return DirectMessage.create({
      ...messageData,
      status: messageData.status ?? "sent",
    });
  }

  async updateContent(messageId, content) {
    return DirectMessage.findByIdAndUpdate(
      messageId,
      {
        $set: {
          content,
          editedAt: new Date(),
        },
      },
      { returnDocument: "after" },
    ).populate("senderId", "name username avatarUrl status");
  }

  async deleteForEveryone(messageId) {
    return DirectMessage.findByIdAndUpdate(
      messageId,
      {
        $set: {
          deletedForEveryone: true,
          deletedAt: new Date(),
          content: "",
        },
      },
      { returnDocument: "after" },
    ).populate("senderId", "name username avatarUrl status");
  }

  async deleteForUser(messageId, userId) {
    return DirectMessage.findByIdAndUpdate(
      messageId,
      {
        $addToSet: { deletedFor: userId },
      },
      { returnDocument: "after" },
    ).populate("senderId", "name username avatarUrl status");
  }

  async advanceStatus({ messageId, status, at = new Date() }) {
    const message = await DirectMessage.findById(messageId);

    if (!message) return null;

    const currentRank = STATUS_RANK[message.status] ?? 0;
    const nextRank = STATUS_RANK[status] ?? 0;

    if (nextRank <= currentRank) {
      return message;
    }

    message.status = status;

    if (status === "delivered" && !message.deliveredAt) {
      message.deliveredAt = at;
    }

    if (status === "seen") {
      if (!message.deliveredAt) {
        message.deliveredAt = at;
      }
      message.seenAt = at;
    }

    await message.save();
    return message;
  }

  async advanceConversationStatus({
    conversationId,
    viewerUserId,
    status,
    at = new Date(),
  }) {
    const filter = {
      conversationId,
      senderId: { $ne: viewerUserId },
      deletedForEveryone: { $ne: true },
    };

    if (status === "delivered") {
      filter.status = "sent";
    } else if (status === "seen") {
      filter.status = { $in: ["sent", "delivered"] };
    } else {
      return [];
    }

    const messages = await DirectMessage.find(filter).select(
      "_id conversationId senderId status deliveredAt seenAt",
    );

    if (messages.length === 0) {
      return [];
    }

    const ids = messages.map((message) => message._id);

    if (status === "seen") {
      await DirectMessage.updateMany(
        { _id: { $in: ids }, deliveredAt: null },
        { $set: { deliveredAt: at } },
      );
      await DirectMessage.updateMany(
        { _id: { $in: ids } },
        { $set: { status: "seen", seenAt: at } },
      );
    } else {
      await DirectMessage.updateMany(
        { _id: { $in: ids } },
        { $set: { status, deliveredAt: at } },
      );
    }

    return messages.map((message) => ({
      id: String(message._id),
      conversationId: String(message.conversationId),
      senderId: String(message.senderId),
      status,
      deliveredAt: status === "delivered" || status === "seen" ? at : message.deliveredAt,
      seenAt: status === "seen" ? at : message.seenAt,
    }));
  }
}
