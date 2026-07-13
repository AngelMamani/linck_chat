export class ITokenService {
  sign(_userId) {
    throw new Error("ITokenService.sign no implementado.");
  }

  signPasswordReset(_email) {
    throw new Error("ITokenService.signPasswordReset no implementado.");
  }

  verify(_token) {
    throw new Error("ITokenService.verify no implementado.");
  }

  verifyPasswordReset(_token) {
    throw new Error("ITokenService.verifyPasswordReset no implementado.");
  }
}
