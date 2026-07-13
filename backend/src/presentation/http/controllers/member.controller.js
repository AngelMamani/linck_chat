import { sendHttpError } from "../utils/HttpErrorHandler.js";
import {
  getMembersByServerUseCase,
  getMyServersUseCase,
  getServersByUserUseCase,
  joinServerUseCase,
  leaveServerUseCase,
  updateMemberRoleUseCase,
  removeServerMemberUseCase,
} from "../../composition/container.js";

export async function getMembersByServer(req, res) {
  try {
    const result = await getMembersByServerUseCase.execute({
      serverId: req.params.serverId,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al listar miembros.");
  }
}

export async function getServersByUser(req, res) {
  try {
    const result = await getServersByUserUseCase.execute({
      userId: req.params.userId,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al listar servidores del usuario.");
  }
}

export async function getMyServers(req, res) {
  try {
    const result = await getMyServersUseCase.execute({
      userId: req.user._id,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al listar tus servidores.");
  }
}

export async function joinServer(req, res) {
  try {
    const result = await joinServerUseCase.execute({
      serverId: req.params.serverId,
      userId: req.user._id,
      username: req.user.username,
    });
    return res.status(201).json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al unirse al servidor.");
  }
}

export async function leaveServer(req, res) {
  try {
    const result = await leaveServerUseCase.execute({
      serverId: req.params.serverId,
      userId: req.user?._id ?? req.user?.id,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al salir del servidor.");
  }
}

export async function updateMemberRole(req, res) {
  try {
    const result = await updateMemberRoleUseCase.execute({
      serverId: req.params.serverId,
      targetUserId: req.params.userId,
      role: req.body.role,
      actorUserId: req.user?._id ?? req.user?.id,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al actualizar el rol del miembro.");
  }
}

export async function removeServerMember(req, res) {
  try {
    const result = await removeServerMemberUseCase.execute({
      serverId: req.params.serverId,
      targetUserId: req.params.userId,
      actorUserId: req.user?._id ?? req.user?.id,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al eliminar miembro.");
  }
}
