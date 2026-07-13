import { toUserDto } from "../../../application/dto/UserDto.js";
import {
  loginUserUseCase,
  registerUserUseCase,
  verifyEmailUseCase,
  resendVerificationCodeUseCase,
  forgotPasswordUseCase,
  verifyPasswordResetCodeUseCase,
  resetPasswordUseCase,
} from "../../composition/container.js";
import { sendHttpError } from "../utils/HttpErrorHandler.js";

export async function register(req, res) {
  try {
    const result = await registerUserUseCase.execute({
      email: req.body.email,
      password: req.body.password,
      name: req.body.name,
      username: req.body.username,
      avatarFile: req.file,
    });

    return res.status(201).json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al registrar usuario.");
  }
}

export async function login(req, res) {
  try {
    const result = await loginUserUseCase.execute({
      email: req.body.email,
      password: req.body.password,
    });

    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al iniciar sesión.");
  }
}

export async function verifyEmail(req, res) {
  try {
    const result = await verifyEmailUseCase.execute({
      email: req.body.email,
      code: req.body.code,
    });

    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al verificar el correo.");
  }
}

export async function resendVerification(req, res) {
  try {
    const result = await resendVerificationCodeUseCase.execute({
      email: req.body.email,
    });

    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al reenviar el código.");
  }
}

export async function forgotPassword(req, res) {
  try {
    const result = await forgotPasswordUseCase.execute({
      email: req.body.email,
    });

    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al solicitar el restablecimiento.");
  }
}

export async function verifyPasswordResetCode(req, res) {
  try {
    const result = await verifyPasswordResetCodeUseCase.execute({
      email: req.body.email,
      code: req.body.code,
    });

    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al confirmar el código.");
  }
}

export async function resetPassword(req, res) {
  try {
    const result = await resetPasswordUseCase.execute({
      email: req.body.email,
      code: req.body.code,
      password: req.body.password,
      resetToken: req.body.resetToken,
    });

    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al restablecer la contraseña.");
  }
}

export async function me(req, res) {
  return res.json({
    user: toUserDto(req.user),
  });
}
