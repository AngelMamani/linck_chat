import {
  ConflictError,
  ValidationError,
  User,
  Email,
  Username,
  Password,
  UserStatus,
} from "../../../domain/index.js";
import { toUserDto } from "../../dto/UserDto.js";

export class RegisterUserUseCase {
  constructor({
    userRepository,
    avatarStorage,
    passwordHasher,
    idGenerator,
    tokenService,
  }) {
    this.userRepository = userRepository;
    this.avatarStorage = avatarStorage;
    this.passwordHasher = passwordHasher;
    this.idGenerator = idGenerator;
    this.tokenService = tokenService;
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
      // Solo se puede reemplazar una cuenta legacy no verificada del mismo email.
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
      userDocument.emailVerified = true;
      userDocument.status = UserStatus.online().value;
      userDocument.lastSeen = new Date();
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
        status: UserStatus.online(),
        passwordHash,
        emailVerified: true,
      });

      userDocument = await this.userRepository.create(user.toPersistence());
    }

    const user = User.fromPersistence(userDocument);

    return {
      message: "Cuenta creada. Bienvenido a LinkChat.",
      requiresVerification: false,
      token: this.tokenService.sign(userDocument._id),
      email: normalizedEmail.value,
      user: toUserDto(user),
    };
  }
}
