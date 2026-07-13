import {
  ConflictError,
  Email,
  NotFoundError,
  Username,
  ValidationError,
} from "../../../domain/index.js";
import { toGuestUserDto } from "../../dto/MessageDto.js";
import { toUserDto } from "../../dto/UserDto.js";

export class StartGuestUserUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ username }) {
    const normalizedUsername = Username.create(username);

    const user = await this.userRepository.upsertGuestByUsername(normalizedUsername.value);

    return {
      message: "Usuario iniciado correctamente",
      user: toGuestUserDto(user),
    };
  }
}

export class GetUsersUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute() {
    const users = await this.userRepository.findAll();

    return {
      total: users.length,
      users,
    };
  }
}

export class UpdateProfileUseCase {
  constructor(userRepository, avatarStorage) {
    this.userRepository = userRepository;
    this.avatarStorage = avatarStorage;
  }

  async execute({ userId, name, username, email, avatarFile }) {
    if (!userId) {
      throw new ValidationError("Usuario no autenticado.");
    }

    if (!name?.trim() || !username?.trim() || !email?.trim()) {
      throw new ValidationError("Nombre, username y email son obligatorios.");
    }

    const user = await this.userRepository.findById(userId);

    if (!user) {
      throw new NotFoundError("Usuario no encontrado.");
    }

    const normalizedEmail = Email.create(email);
    const normalizedUsername = Username.create(username);
    const normalizedName = name.trim();
    const currentId = String(user._id ?? user.id);

    if (normalizedUsername.value !== user.username) {
      const usernameTaken = await this.userRepository.findByUsername(
        normalizedUsername.value,
      );

      if (usernameTaken && String(usernameTaken._id) !== currentId) {
        throw new ConflictError("Ese username ya está en uso. Elige otro.");
      }
    }

    if (normalizedEmail.value !== user.email) {
      const emailTaken = await this.userRepository.findByEmail(
        normalizedEmail.value,
      );

      if (emailTaken && String(emailTaken._id) !== currentId) {
        throw new ConflictError("Ya existe un usuario registrado con ese email.");
      }

      user.emailVerified = false;
    }

    if (avatarFile) {
      user.avatarUrl = await this.avatarStorage.uploadAvatar(
        avatarFile,
        currentId,
      );
    }

    user.name = normalizedName;
    user.username = normalizedUsername.value;
    user.email = normalizedEmail.value;

    await this.userRepository.save(user);

    return {
      message: "Perfil actualizado correctamente",
      user: toUserDto(user),
    };
  }
}
