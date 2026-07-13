import { sendHttpError } from "../utils/HttpErrorHandler.js";
import {
  getUsersUseCase,
  startGuestUserUseCase,
  updateProfileUseCase,
} from "../../composition/container.js";

export async function startUser(req, res) {
  try {
    const result = await startGuestUserUseCase.execute({
      username: req.body.username,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al iniciar usuario.");
  }
}

export async function getUsers(req, res) {
  try {
    const result = await getUsersUseCase.execute();
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al obtener usuarios.");
  }
}

export async function updateMe(req, res) {
  try {
    const result = await updateProfileUseCase.execute({
      userId: String(req.user._id ?? req.user.id),
      name: req.body.name,
      username: req.body.username,
      email: req.body.email,
      avatarFile: req.file,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al actualizar el perfil.");
  }
}
