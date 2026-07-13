export class IEmailService {
  async sendVerificationCode(_input) {
    throw new Error("IEmailService.sendVerificationCode no implementado.");
  }

  async sendPasswordResetCode(_input) {
    throw new Error("IEmailService.sendPasswordResetCode no implementado.");
  }

  isConfigured() {
    throw new Error("IEmailService.isConfigured no implementado.");
  }
}
