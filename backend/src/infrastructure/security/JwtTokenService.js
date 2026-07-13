import jwt from "jsonwebtoken";
import { ITokenService } from "../../domain/ports/ITokenService.js";

export class JwtTokenService extends ITokenService {
  sign(userId) {
    return jwt.sign({ userId }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });
  }

  signPasswordReset(email) {
    return jwt.sign(
      {
        email,
        purpose: "password_reset",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "15m",
      },
    );
  }

  verify(token) {
    return jwt.verify(token, process.env.JWT_SECRET);
  }

  verifyPasswordReset(token) {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    if (payload?.purpose !== "password_reset" || !payload?.email) {
      throw new Error("Token de restablecimiento inválido.");
    }

    return payload;
  }
}
