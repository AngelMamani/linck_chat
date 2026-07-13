import {
  UnauthorizedError,
  ValidationError,
  NotFoundError,
  User,
  Email,
  Password,
} from "../../../domain/index.js";
import {
  EMAIL_VERIFICATION_PURPOSE,
  PASSWORD_RESET_PURPOSE,
  VERIFICATION_CODE_MAX_ATTEMPTS,
} from "../../../domain/constants/EmailVerification.js";
import { toUserDto } from "../../dto/UserDto.js";
import { logEmailCode } from "./emailDebug.js";

export class VerifyEmailUseCase {
  constructor({
    userRepository,
    emailVerificationRepository,
    verificationCodeService,
    tokenService,
  }) {
    this.userRepository = userRepository;
    this.emailVerificationRepository = emailVerificationRepository;
    this.verificationCodeService = verificationCodeService;
    this.tokenService = tokenService;
  }

  async execute({ email, code }) {
    if (!email?.trim() || !code?.trim()) {
      throw new ValidationError("Email y código son obligatorios.");
    }

    const normalizedEmail = Email.create(email);
    const normalizedCode = String(code).trim();

    if (!/^\d{6}$/.test(normalizedCode)) {
      throw new ValidationError("El código debe tener 6 dígitos.");
    }

    const userDocument = await this.userRepository.findByEmail(normalizedEmail.value);

    if (!userDocument) {
      throw new NotFoundError("No encontramos una cuenta con ese correo.");
    }

    if (userDocument.emailVerified !== false) {
      const user = User.fromPersistence(userDocument);
      user.markOnline();
      userDocument.status = user.status.value;
      userDocument.lastSeen = user.lastSeen;
      await this.userRepository.save(userDocument);

      return {
        message: "Tu correo ya estaba verificado.",
        token: this.tokenService.sign(userDocument._id),
        user: toUserDto(user),
      };
    }

    const verification =
      await this.emailVerificationRepository.findActiveByEmailAndPurpose(
        normalizedEmail.value,
        EMAIL_VERIFICATION_PURPOSE,
      );

    if (!verification) {
      throw new UnauthorizedError(
        "El código expiró o no es válido. Solicita uno nuevo.",
        { code: "CODE_EXPIRED" },
      );
    }

    if (verification.attempts >= VERIFICATION_CODE_MAX_ATTEMPTS) {
      throw new UnauthorizedError(
        "Demasiados intentos fallidos. Solicita un código nuevo.",
        { code: "TOO_MANY_ATTEMPTS" },
      );
    }

    const isValid = this.verificationCodeService.compareCode(
      normalizedCode,
      verification.codeHash,
    );

    if (!isValid) {
      verification.attempts += 1;
      await this.emailVerificationRepository.save(verification);
      throw new UnauthorizedError("Código incorrecto.", { code: "INVALID_CODE" });
    }

    userDocument.emailVerified = true;
    const user = User.fromPersistence(userDocument);
    user.markEmailVerified();
    user.markOnline();
    userDocument.status = user.status.value;
    userDocument.lastSeen = user.lastSeen;
    await this.userRepository.save(userDocument);
    await this.emailVerificationRepository.deleteByEmailAndPurpose(
      normalizedEmail.value,
      EMAIL_VERIFICATION_PURPOSE,
    );

    return {
      message: "Correo verificado. Ya puedes usar LinkChat.",
      token: this.tokenService.sign(userDocument._id),
      user: toUserDto(user),
    };
  }
}

export class ResendVerificationCodeUseCase {
  constructor({
    userRepository,
    emailVerificationRepository,
    verificationCodeService,
    emailService,
  }) {
    this.userRepository = userRepository;
    this.emailVerificationRepository = emailVerificationRepository;
    this.verificationCodeService = verificationCodeService;
    this.emailService = emailService;
  }

  async execute({ email }) {
    if (!email?.trim()) {
      throw new ValidationError("El email es obligatorio.");
    }

    const normalizedEmail = Email.create(email);
    const userDocument = await this.userRepository.findByEmail(normalizedEmail.value);

    if (!userDocument) {
      throw new NotFoundError("No encontramos una cuenta con ese correo.");
    }

    if (userDocument.emailVerified !== false) {
      return {
        message: "Tu correo ya está verificado. Puedes iniciar sesión.",
        alreadyVerified: true,
        email: normalizedEmail.value,
      };
    }

    const existing =
      await this.emailVerificationRepository.findActiveByEmailAndPurpose(
        normalizedEmail.value,
        EMAIL_VERIFICATION_PURPOSE,
      );

    const cooldownSeconds =
      this.verificationCodeService.getResendCooldownRemainingSeconds(
        existing?.lastSentAt,
      );

    if (cooldownSeconds > 0) {
      throw new ValidationError(
        `Espera ${cooldownSeconds}s antes de pedir otro código.`,
        { code: "RESEND_COOLDOWN", retryAfterSeconds: cooldownSeconds },
      );
    }

    const code = this.verificationCodeService.generateCode();
    const codeHash = this.verificationCodeService.hashCode(code);
    const expiresAt = this.verificationCodeService.getExpirationDate();

    await this.emailVerificationRepository.upsertCode({
      email: normalizedEmail.value,
      purpose: EMAIL_VERIFICATION_PURPOSE,
      codeHash,
      expiresAt,
      lastSentAt: new Date(),
    });

    await this.emailService.sendVerificationCode({
      to: normalizedEmail.value,
      code,
      name: userDocument.name,
    });

    logEmailCode({
      email: normalizedEmail.value,
      code,
      purpose: EMAIL_VERIFICATION_PURPOSE,
    });

    return {
      message: "Te enviamos un nuevo código de verificación.",
      email: normalizedEmail.value,
    };
  }
}

export class ForgotPasswordUseCase {
  constructor({
    userRepository,
    emailVerificationRepository,
    verificationCodeService,
    emailService,
  }) {
    this.userRepository = userRepository;
    this.emailVerificationRepository = emailVerificationRepository;
    this.verificationCodeService = verificationCodeService;
    this.emailService = emailService;
  }

  async execute({ email }) {
    if (!email?.trim()) {
      throw new ValidationError("El email es obligatorio.");
    }

    const normalizedEmail = Email.create(email);
    const genericMessage =
      "Si el correo está registrado, te enviamos un código para restablecer la contraseña.";

    const userDocument = await this.userRepository.findByEmail(normalizedEmail.value);

    if (!userDocument || !userDocument.passwordHash) {
      return {
        message: genericMessage,
        email: normalizedEmail.value,
      };
    }

    const existing =
      await this.emailVerificationRepository.findActiveByEmailAndPurpose(
        normalizedEmail.value,
        PASSWORD_RESET_PURPOSE,
      );

    const cooldownSeconds =
      this.verificationCodeService.getResendCooldownRemainingSeconds(
        existing?.lastSentAt,
      );

    if (cooldownSeconds > 0) {
      throw new ValidationError(
        `Espera ${cooldownSeconds}s antes de pedir otro código.`,
      );
    }

    const code = this.verificationCodeService.generateCode();
    const codeHash = this.verificationCodeService.hashCode(code);
    const expiresAt = this.verificationCodeService.getExpirationDate();

    await this.emailVerificationRepository.upsertCode({
      email: normalizedEmail.value,
      purpose: PASSWORD_RESET_PURPOSE,
      codeHash,
      expiresAt,
      lastSentAt: new Date(),
    });

    await this.emailService.sendPasswordResetCode({
      to: normalizedEmail.value,
      code,
      name: userDocument.name,
    });

    logEmailCode({
      email: normalizedEmail.value,
      code,
      purpose: PASSWORD_RESET_PURPOSE,
    });

    return {
      message: "Te enviamos un código a tu correo. Revísalo e ingrésalo para continuar.",
      email: normalizedEmail.value,
      requiresCode: true,
    };
  }
}

export class VerifyPasswordResetCodeUseCase {
  constructor({
    userRepository,
    emailVerificationRepository,
    verificationCodeService,
    tokenService,
  }) {
    this.userRepository = userRepository;
    this.emailVerificationRepository = emailVerificationRepository;
    this.verificationCodeService = verificationCodeService;
    this.tokenService = tokenService;
  }

  async execute({ email, code }) {
    if (!email?.trim() || !code?.trim()) {
      throw new ValidationError("Email y código son obligatorios.");
    }

    const normalizedEmail = Email.create(email);
    const normalizedCode = String(code).trim();

    if (!/^\d{6}$/.test(normalizedCode)) {
      throw new ValidationError("El código debe tener 6 dígitos.");
    }

    const userDocument = await this.userRepository.findByEmail(normalizedEmail.value);

    if (!userDocument) {
      throw new NotFoundError("No encontramos una cuenta con ese correo.");
    }

    const verification =
      await this.emailVerificationRepository.findActiveByEmailAndPurpose(
        normalizedEmail.value,
        PASSWORD_RESET_PURPOSE,
      );

    if (!verification) {
      throw new UnauthorizedError(
        "El código expiró o no es válido. Solicita uno nuevo.",
      );
    }

    if (verification.attempts >= VERIFICATION_CODE_MAX_ATTEMPTS) {
      throw new UnauthorizedError(
        "Demasiados intentos fallidos. Solicita un código nuevo.",
      );
    }

    const isValid = this.verificationCodeService.compareCode(
      normalizedCode,
      verification.codeHash,
    );

    if (!isValid) {
      verification.attempts += 1;
      await this.emailVerificationRepository.save(verification);
      throw new UnauthorizedError("Código incorrecto.");
    }

    await this.emailVerificationRepository.deleteByEmailAndPurpose(
      normalizedEmail.value,
      PASSWORD_RESET_PURPOSE,
    );

    return {
      message: "Código confirmado. Ahora elige tu nueva contraseña.",
      email: normalizedEmail.value,
      resetToken: this.tokenService.signPasswordReset(normalizedEmail.value),
    };
  }
}

export class ResetPasswordUseCase {
  constructor({
    userRepository,
    emailVerificationRepository,
    verificationCodeService,
    passwordHasher,
    tokenService,
  }) {
    this.userRepository = userRepository;
    this.emailVerificationRepository = emailVerificationRepository;
    this.verificationCodeService = verificationCodeService;
    this.passwordHasher = passwordHasher;
    this.tokenService = tokenService;
  }

  async execute({ email, code, password, resetToken }) {
    if (!password) {
      throw new ValidationError("La nueva contraseña es obligatoria.");
    }

    const validatedPassword = Password.create(password);
    let normalizedEmail;

    if (resetToken?.trim()) {
      try {
        const payload = this.tokenService.verifyPasswordReset(resetToken.trim());
        normalizedEmail = Email.create(payload.email);
      } catch {
        throw new UnauthorizedError(
          "La sesión de restablecimiento expiró. Solicita un código nuevo.",
        );
      }
    } else {
      if (!email?.trim() || !code?.trim()) {
        throw new ValidationError(
          "Debes confirmar el código antes de cambiar la contraseña.",
        );
      }

      normalizedEmail = Email.create(email);
      const normalizedCode = String(code).trim();

      if (!/^\d{6}$/.test(normalizedCode)) {
        throw new ValidationError("El código debe tener 6 dígitos.");
      }

      const verification =
        await this.emailVerificationRepository.findActiveByEmailAndPurpose(
          normalizedEmail.value,
          PASSWORD_RESET_PURPOSE,
        );

      if (!verification) {
        throw new UnauthorizedError(
          "El código expiró o no es válido. Solicita uno nuevo.",
        );
      }

      if (verification.attempts >= VERIFICATION_CODE_MAX_ATTEMPTS) {
        throw new UnauthorizedError(
          "Demasiados intentos fallidos. Solicita un código nuevo.",
        );
      }

      const isValid = this.verificationCodeService.compareCode(
        normalizedCode,
        verification.codeHash,
      );

      if (!isValid) {
        verification.attempts += 1;
        await this.emailVerificationRepository.save(verification);
        throw new UnauthorizedError("Código incorrecto.");
      }

      await this.emailVerificationRepository.deleteByEmailAndPurpose(
        normalizedEmail.value,
        PASSWORD_RESET_PURPOSE,
      );
    }

    const userDocument = await this.userRepository.findByEmail(normalizedEmail.value);

    if (!userDocument) {
      throw new NotFoundError("No encontramos una cuenta con ese correo.");
    }

    userDocument.passwordHash = await this.passwordHasher.hash(
      validatedPassword.value,
    );

    if (userDocument.emailVerified === false) {
      userDocument.emailVerified = true;
    }

    await this.userRepository.save(userDocument);
    await this.emailVerificationRepository.deleteByEmailAndPurpose(
      normalizedEmail.value,
      EMAIL_VERIFICATION_PURPOSE,
    );

    return {
      message: "Contraseña actualizada. Ya puedes iniciar sesión.",
      email: normalizedEmail.value,
    };
  }
}
