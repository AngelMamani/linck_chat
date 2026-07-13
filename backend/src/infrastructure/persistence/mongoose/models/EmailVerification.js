import mongoose from "mongoose";
import {
  EMAIL_VERIFICATION_PURPOSE,
  PASSWORD_RESET_PURPOSE,
} from "../../../../domain/constants/EmailVerification.js";

const emailVerificationSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: [EMAIL_VERIFICATION_PURPOSE, PASSWORD_RESET_PURPOSE],
      required: true,
    },
    codeHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    lastSentAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

emailVerificationSchema.index({ email: 1, purpose: 1 }, { unique: true });
emailVerificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("EmailVerification", emailVerificationSchema);
