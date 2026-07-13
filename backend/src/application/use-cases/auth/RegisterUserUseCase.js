import {
  ConflictError,
  ValidationError,
  User,
  Email,
  Username,
  Password,
  UserStatus,
} from "../../../domain/index.js";
import {
  EMAIL_VERIFICATION_PURPOSE,
} from "../../../domain/constants/EmailVerification.js";
import { toUserDto } from "../../dto/UserDto.js";
import { logEmailCode } from "./emailDebug.js";

export class RegisterUserUseCase {
  constructor({
    userRepository,
    avatarStorage,
    passwordHasher,
    idGenerator,
    emailVerificationRepository,
    verificationCodeService,
    emailService,
  }) {
    this.userRepository = userRepository;
    this.avatarStorage = avatarStorage;
    this.passwordHasher = passwordHasher;
    this.idGenerator = idGenerator;
    this.emailVerificationRepository = emailVerificationRepository;
    this.verificationCodeService = verificationCodeService;
    this.emailService = emailService;
  }

  async execute({ email, password, name, username, avatarFile }) {
    if (!email?.trim() || !password || !name?.trim()) {
      throw new ValidationError("Nombre, username, email y contraseña son obligatorios.");
    }

    const normalizedEmail = Email.create(email);
    const normalizedUsername = Username.create(username || name);
    const validatedPassword = Password.create(password);
    const normalizedName = name.trim();

    const existingUser = await this.userRepository.findByEmailOrUsername(
      normalizedEmail.value,
      normalizedUsername.value,
    );

    if (existingUser) {
      const sameEmail = existingUser.email === normalizedEmail.value;
      const sameUsername = existingUser.username === normalizedUsername.value;
      const canReplaceUnverified =
        sameEmail && existingUser.emailVerified === false;

      if (!canReplaceUnverified) {
        throw new ConflictError(
          sameEmail
            ? "Ya existe un usuario registrado con ese email."
            : "Ese username ya está en uso. Elige otro.",
        );
      }

      if (sameUsername === false) {
        const usernameTaken = await this.userRepository.findByUsername(
          normalizedUsername.value,
        );

        if (
          usernameTaken &&
          String(usernameTaken._id) !== String(existingUser._id)
        ) {
          throw new ConflictError("Ese username ya está en uso. Elige otro.");
        }
      }
    }

    const passwordHash = await this.passwordHasher.hash(validatedPassword.value);
    let userDocument;

    if (existingUser && existingUser.emailVerified === false) {
      userDocument = await this.userRepository.findByEmail(normalizedEmail.value);
      const avatarUrl = avatarFile
        ? await this.avatarStorage.uploadAvatar(avatarFile, String(userDocument._id))
        : userDocument.avatarUrl;

      userDocument.name = normalizedName;
      userDocument.username = normalizedUsername.value;
      userDocument.passwordHash = passwordHash;
      userDocument.avatarUrl = avatarUrl;
      userDocument.emailVerified = false;
      await this.userRepository.save(userDocument);
    } else {
      const userId = this.idGenerator.generate();
      const avatarUrl = avatarFile
        ? await this.avatarStorage.uploadAvatar(avatarFile, userId.value)
        : null;

      const user = new User({
        id: userId,
        email: normalizedEmail,
        name: normalizedName,
        username: normalizedUsername,
        avatarUrl,
        status: UserStatus.offline(),
        passwordHash,
        emailVerified: false,
      });

      userDocument = await this.userRepository.create(user.toPersistence());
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
      name: normalizedName,
    });

    logEmailCode({
      email: normalizedEmail.value,
      code,
      purpose: EMAIL_VERIFICATION_PURPOSE,
    });

    const user = User.fromPersistence(userDocument);

    return {
      message:
        "Te enviamos un código de verificación a tu correo. Ingrésalo para activar tu cuenta.",
      requiresVerification: true,
      email: normalizedEmail.value,
      user: toUserDto(user),
    };
  }
}
