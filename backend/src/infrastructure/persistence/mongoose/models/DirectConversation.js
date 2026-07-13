import mongoose from "mongoose";

const directConversationSchema = new mongoose.Schema(
  {
    participantIds: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
      ],
      required: true,
      validate: {
        validator(value) {
          return Array.isArray(value) && value.length === 2;
        },
        message: "Una conversación privada requiere exactamente dos participantes.",
      },
    },
    pairKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    lastMessageAt: {
      type: Date,
      default: null,
    },
    lastMessagePreview: {
      type: String,
      default: "",
      trim: true,
      maxlength: 240,
    },
    lastSenderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  {
    timestamps: true,
  },
);

directConversationSchema.index({ participantIds: 1, lastMessageAt: -1 });

export default mongoose.model("DirectConversation", directConversationSchema);
