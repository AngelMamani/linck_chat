import mongoose from "mongoose";
import { buildParticipantPair } from "../../../../domain/entities/DirectConversation.js";
import { IDirectConversationRepository } from "../../../../domain/ports/IDirectConversationRepository.js";
import DirectConversation from "../models/DirectConversation.js";

function toObjectIds(participantIds) {
  return participantIds.map((id) => new mongoose.Types.ObjectId(String(id)));
}

function buildPairKey(userIdA, userIdB) {
  return buildParticipantPair(userIdA, userIdB).join(":");
}

const participantPopulate = {
  path: "participantIds",
  select: "name username avatarUrl status lastSeen",
};

let indexesReady;

async function ensureConversationIndexes() {
  if (indexesReady) {
    return indexesReady;
  }

  indexesReady = (async () => {
    try {
      await DirectConversation.collection.dropIndex("participantIds_1");
    } catch (error) {
      if (error?.codeName !== "IndexNotFound" && error?.code !== 27) {
        console.warn("No se pudo eliminar el índice participantIds_1:", error.message);
      }
    }

    const legacyConversations = await DirectConversation.find({
      $or: [{ pairKey: { $exists: false } }, { pairKey: null }, { pairKey: "" }],
    }).select("_id participantIds");

    for (const conversation of legacyConversations) {
      const ids = (conversation.participantIds ?? []).map((id) => String(id));

      if (ids.length !== 2) continue;

      conversation.pairKey = buildParticipantPair(ids[0], ids[1]).join(":");
      await conversation.save();
    }

    await DirectConversation.syncIndexes();
  })();

  return indexesReady;
}

export class MongooseDirectConversationRepository extends IDirectConversationRepository {
  async findByParticipantPair(userIdA, userIdB) {
    await ensureConversationIndexes();

    const pairKey = buildPairKey(userIdA, userIdB);
    const participantIds = toObjectIds(buildParticipantPair(userIdA, userIdB));

    return DirectConversation.findOne({
      $or: [
        { pairKey },
        { participantIds: { $all: participantIds, $size: 2 } },
      ],
    }).populate(participantPopulate);
  }

  async getOrCreateByParticipantPair(userIdA, userIdB) {
    await ensureConversationIndexes();

    const sortedIds = buildParticipantPair(userIdA, userIdB);
    const pairKey = sortedIds.join(":");
    const participantIds = toObjectIds(sortedIds);

    const existing = await DirectConversation.findOne({
      $or: [
        { pairKey },
        { participantIds: { $all: participantIds, $size: 2 } },
      ],
    }).populate(participantPopulate);

    if (existing) {
      if (!existing.pairKey) {
        existing.pairKey = pairKey;
        await existing.save();
      }

      return existing;
    }

    try {
      return await DirectConversation.findOneAndUpdate(
        { pairKey },
        {
          $setOnInsert: {
            pairKey,
            participantIds,
          },
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true,
        },
      ).populate(participantPopulate);
    } catch (error) {
      if (error?.code !== 11000) {
        throw error;
      }

      const raced = await this.findByParticipantPair(userIdA, userIdB);

      if (!raced) {
        throw error;
      }

      return raced;
    }
  }

  async findById(conversationId) {
    return DirectConversation.findById(conversationId).populate(participantPopulate);
  }

  async findByUserId(userId) {
    return DirectConversation.find({
      participantIds: new mongoose.Types.ObjectId(String(userId)),
    })
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .populate(participantPopulate);
  }

  async create(conversationData) {
    await ensureConversationIndexes();

    const participantIds = conversationData.participantIds ?? [];
    const pairKey =
      conversationData.pairKey ??
      buildParticipantPair(participantIds[0], participantIds[1]).join(":");

    return DirectConversation.create({
      ...conversationData,
      pairKey,
      participantIds: toObjectIds(participantIds),
    });
  }

  async updateMetadata(conversationId, metadata) {
    return DirectConversation.findByIdAndUpdate(conversationId, metadata, {
      returnDocument: "after",
    });
  }

  async incrementUnread(conversationId, userId) {
    const key = String(userId);

    return DirectConversation.findByIdAndUpdate(
      conversationId,
      { $inc: { [`unreadCounts.${key}`]: 1 } },
      { returnDocument: "after" },
    );
  }

  async resetUnread(conversationId, userId) {
    const key = String(userId);

    return DirectConversation.findByIdAndUpdate(
      conversationId,
      { $set: { [`unreadCounts.${key}`]: 0 } },
      { returnDocument: "after" },
    );
  }
}
