export class IEmailVerificationRepository {
  async upsertCode(_data) {
    throw new Error("IEmailVerificationRepository.upsertCode no implementado.");
  }

  async findActiveByEmailAndPurpose(_email, _purpose) {
    throw new Error(
      "IEmailVerificationRepository.findActiveByEmailAndPurpose no implementado.",
    );
  }

  async save(_document) {
    throw new Error("IEmailVerificationRepository.save no implementado.");
  }

  async deleteByEmailAndPurpose(_email, _purpose) {
    throw new Error(
      "IEmailVerificationRepository.deleteByEmailAndPurpose no implementado.",
    );
  }
}
