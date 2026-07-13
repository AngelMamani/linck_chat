import { sendHttpError } from "../utils/HttpErrorHandler.js";
import {
  createChannelUseCase,
  getChannelByIdUseCase,
  getChannelsByServerUseCase,
  deleteChannelUseCase,
} from "../../composition/container.js";

export async function createChannel(req, res) {
  try {
    const result = await createChannelUseCase.execute({
      name: req.body.name,
      serverId: req.body.serverId,
      userId: req.user?._id ?? req.user?.id,
    });
    return res.status(201).json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al crear canal.");
  }
}

export async function getChannelsByServer(req, res) {
  try {
    const result = await getChannelsByServerUseCase.execute({
      serverId: req.params.serverId,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al listar canales.");
  }
}

export async function getChannelById(req, res) {
  try {
    const channel = await getChannelByIdUseCase.execute({ id: req.params.id });
    return res.json(channel);
  } catch (error) {
    return sendHttpError(res, error, "Error al obtener canal.");
  }
}

export async function deleteChannel(req, res) {
  try {
    const result = await deleteChannelUseCase.execute({
      channelId: req.params.id,
      userId: req.user?._id ?? req.user?.id,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al eliminar canal.");
  }
}
