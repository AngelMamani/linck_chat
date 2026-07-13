import { sendHttpError } from "../utils/HttpErrorHandler.js";
import {
  createServerUseCase,
  getServerByIdUseCase,
  getServersUseCase,
  assertServerOwnerUseCase,
  updateServerVisibilityUseCase,
  deleteServerUseCase,
} from "../../composition/container.js";

export async function createServer(req, res) {
  try {
    const result = await createServerUseCase.execute({
      name: req.body.name,
      description: req.body.description,
      visibility: req.body.visibility,
      ownerId: req.user?._id ?? req.user?.id,
    });
    return res.status(201).json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al crear servidor.");
  }
}

export async function getServers(req, res) {
  try {
    const result = await getServersUseCase.execute();
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al listar servidores.");
  }
}

export async function getServerById(req, res) {
  try {
    const server = await getServerByIdUseCase.execute({ id: req.params.id });
    return res.json(server);
  } catch (error) {
    return sendHttpError(res, error, "Error al obtener servidor.");
  }
}

export async function assertServerOwner(req, res) {
  try {
    const result = await assertServerOwnerUseCase.execute({
      serverId: req.params.id,
      userId: req.user?._id ?? req.user?.id,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "No autorizado para gestionar este servidor.");
  }
}

export async function updateServerVisibility(req, res) {
  try {
    const result = await updateServerVisibilityUseCase.execute({
      serverId: req.params.id,
      visibility: req.body.visibility,
      userId: req.user?._id ?? req.user?.id,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al actualizar la visibilidad.");
  }
}

export async function deleteServer(req, res) {
  try {
    const result = await deleteServerUseCase.execute({
      serverId: req.params.id,
      userId: req.user?._id ?? req.user?.id,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al eliminar el servidor.");
  }
}
