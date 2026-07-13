import crypto from "crypto";
import {
  VERIFICATION_CODE_LENGTH,
  VERIFICATION_CODE_TTL_MINUTES,
  VERIFICATION_RESEND_COOLDOWN_SECONDS,
} from "../../domain/constants/EmailVerification.js";

export class VerificationCodeService {
  generateCode() {
    const max = 10 ** VERIFICATION_CODE_LENGTH;
    const value = crypto.randomInt(0, max);
    return String(value).padStart(VERIFICATION_CODE_LENGTH, "0");
  }

  hashCode(code) {
    return crypto.createHash("sha256").update(String(code).trim()).digest("hex");
  }

  compareCode(code, codeHash) {
    const incomingHash = this.hashCode(code);
    const expected = Buffer.from(codeHash, "hex");
    const actual = Buffer.from(incomingHash, "hex");

    if (expected.length !== actual.length) {
      return false;
    }

    return crypto.timingSafeEqual(expected, actual);
  }

  getExpirationDate(from = new Date()) {
    return new Date(from.getTime() + VERIFICATION_CODE_TTL_MINUTES * 60 * 1000);
  }

  getResendCooldownRemainingSeconds(lastSentAt, now = new Date()) {
    if (!lastSentAt) {
      return 0;
    }

    const elapsedMs = now.getTime() - new Date(lastSentAt).getTime();
    const remainingMs =
      VERIFICATION_RESEND_COOLDOWN_SECONDS * 1000 - elapsedMs;

    return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
  }
}
