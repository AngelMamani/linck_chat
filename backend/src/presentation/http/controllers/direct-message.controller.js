import {
  getDirectMessagesUseCase,
  getOrCreateDirectConversationUseCase,
  listDirectConversationsUseCase,
} from "../../composition/container.js";
import { sendHttpError } from "../utils/HttpErrorHandler.js";

export async function listDirectConversations(req, res) {
  try {
    const result = await listDirectConversationsUseCase.execute({
      userId: req.user._id,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al listar conversaciones privadas.");
  }
}

export async function openDirectConversation(req, res) {
  try {
    const result = await getOrCreateDirectConversationUseCase.execute({
      userId: req.user._id,
      targetUserId: req.body?.targetUserId,
    });
    return res.status(200).json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al abrir la conversación privada.");
  }
}

export async function getDirectMessages(req, res) {
  try {
    const result = await getDirectMessagesUseCase.execute({
      userId: req.user._id,
      conversationId: req.params.conversationId,
      limit: req.query.limit,
    });
    return res.json(result);
  } catch (error) {
    return sendHttpError(res, error, "Error al cargar mensajes privados.");
  }
}
