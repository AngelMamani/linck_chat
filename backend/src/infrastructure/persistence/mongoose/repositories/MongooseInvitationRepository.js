import { IInvitationRepository } from "../../../../domain/ports/IInvitationRepository.js";
import Invitation from "../models/Invitation.js";

export class MongooseInvitationRepository extends IInvitationRepository {
  async findByCode(code) {
    const normalized = String(code ?? "").trim().toLowerCase();
    return Invitation.findOne({ code: normalized }).populate(
      "serverId",
      "name description",
    );
  }

  async findActiveByCode(code) {
    const normalized = String(code ?? "").trim().toLowerCase();
    return Invitation.findOne({ code: normalized, active: true }).populate(
      "serverId",
    );
  }

  async findAll() {
    return Invitation.find()
      .populate("serverId", "name description")
      .sort({ createdAt: -1 });
  }

  async findByServerId(serverId) {
    return Invitation.find({ serverId })
      .populate("serverId", "name description")
      .sort({ createdAt: -1 });
  }

  async create(invitationData) {
    return Invitation.create({
      ...invitationData,
      code: String(invitationData.code ?? "").trim().toLowerCase(),
    });
  }

  async save(invitation) {
    return invitation.save();
  }

  async deactivateByCode(code) {
    const normalized = String(code ?? "").trim().toLowerCase();
    return Invitation.findOneAndUpdate(
      { code: normalized },
      { active: false },
      { new: true },
    );
  }

  async deleteByServerId(serverId) {
    return Invitation.deleteMany({ serverId });
  }
}
