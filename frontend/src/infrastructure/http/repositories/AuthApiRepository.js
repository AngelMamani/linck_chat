import { IAuthRepository } from "../../../domain/ports/IAuthRepository.js";

export class AuthApiRepository extends IAuthRepository {
  constructor(httpClient) {
    super();
    this.httpClient = httpClient;
  }

  async register({ name, username, email, password, avatar }) {
    const formData = new FormData();
    formData.append("name", name);
    formData.append("username", username);
    formData.append("email", email);
    formData.append("password", password);
    if (avatar) formData.append("avatar", avatar);

    return this.httpClient.request("/api/auth/register", {
      method: "POST",
      body: formData,
    });
  }

  async login({ email, password }) {
    return this.httpClient.request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }

  async verifyEmail({ email, code }) {
    return this.httpClient.request("/api/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ email, code }),
    });
  }

  async resendVerification({ email }) {
    return this.httpClient.request("/api/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  }

  async forgotPassword({ email }) {
    return this.httpClient.request("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  }

  async verifyPasswordResetCode({ email, code }) {
    return this.httpClient.request("/api/auth/verify-reset-code", {
      method: "POST",
      body: JSON.stringify({ email, code }),
    });
  }

  async resetPassword({ email, code, password, resetToken }) {
    return this.httpClient.request("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email, code, password, resetToken }),
    });
  }

  async getCurrentUser() {
    return this.httpClient.request("/api/auth/me");
  }
}
