export class IAuthRepository {
  async register(_input) {
    throw new Error("IAuthRepository.register no implementado.");
  }

  async login(_input) {
    throw new Error("IAuthRepository.login no implementado.");
  }

  async verifyEmail(_input) {
    throw new Error("IAuthRepository.verifyEmail no implementado.");
  }

  async resendVerification(_input) {
    throw new Error("IAuthRepository.resendVerification no implementado.");
  }

  async forgotPassword(_input) {
    throw new Error("IAuthRepository.forgotPassword no implementado.");
  }

  async verifyPasswordResetCode(_input) {
    throw new Error("IAuthRepository.verifyPasswordResetCode no implementado.");
  }

  async resetPassword(_input) {
    throw new Error("IAuthRepository.resetPassword no implementado.");
  }

  async getCurrentUser() {
    throw new Error("IAuthRepository.getCurrentUser no implementado.");
  }
}
