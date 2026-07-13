import { IEmailVerificationRepository } from "../../../../domain/ports/IEmailVerificationRepository.js";
import EmailVerification from "../models/EmailVerification.js";

export class MongooseEmailVerificationRepository extends IEmailVerificationRepository {
  async upsertCode({ email, purpose, codeHash, expiresAt, lastSentAt }) {
    return EmailVerification.findOneAndUpdate(
      { email, purpose },
      {
        $set: {
          codeHash,
          expiresAt,
          lastSentAt: lastSentAt ?? new Date(),
          attempts: 0,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      },
    );
  }

  async findActiveByEmailAndPurpose(email, purpose) {
    return EmailVerification.findOne({
      email,
      purpose,
      expiresAt: { $gt: new Date() },
    });
  }

  async save(document) {
    return document.save();
  }

  async deleteByEmailAndPurpose(email, purpose) {
    return EmailVerification.deleteOne({ email, purpose });
  }
}
