import "../../domain/entities/user.dart";
import "../../domain/errors/app_exception.dart";
import "../../domain/repositories/auth_repository.dart";
import "api_client.dart";

class AuthApiRepository implements AuthRepository {
  AuthApiRepository(this._api);

  final ApiClient _api;

  @override
  Future<({User user, String token})> login({
    required String email,
    required String password,
  }) async {
    final data = await _api.request(
      "/api/auth/login",
      method: "POST",
      auth: false,
      body: {"email": email.trim(), "password": password},
    );

    final token = data["token"]?.toString();
    final userJson = data["user"];
    if (token == null || userJson is! Map<String, dynamic>) {
      throw AppException("Respuesta de login inválida.");
    }

    return (user: User.fromJson(userJson), token: token);
  }

  @override
  Future<({String message, String email, User? user, String? token})> register({
    required String name,
    required String username,
    required String email,
    required String password,
  }) async {
    final data = await _api.request(
      "/api/auth/register",
      method: "POST",
      auth: false,
      body: {
        "name": name.trim(),
        "username": username.trim(),
        "email": email.trim(),
        "password": password,
      },
    );

    final userJson = data["user"];
    return (
      message: (data["message"] ?? "Cuenta creada.").toString(),
      email: (data["email"] ?? email).toString(),
      user: userJson is Map<String, dynamic> ? User.fromJson(userJson) : null,
      token: data["token"]?.toString(),
    );
  }

  @override
  Future<({User user, String token})> verifyEmail({
    required String email,
    required String code,
  }) async {
    final data = await _api.request(
      "/api/auth/verify-email",
      method: "POST",
      auth: false,
      body: {"email": email.trim(), "code": code.trim()},
    );

    final token = data["token"]?.toString();
    final userJson = data["user"];
    if (token == null || userJson is! Map<String, dynamic>) {
      throw AppException("Respuesta de verificación inválida.");
    }

    return (user: User.fromJson(userJson), token: token);
  }

  @override
  Future<String> resendVerification({required String email}) async {
    final data = await _api.request(
      "/api/auth/resend-verification",
      method: "POST",
      auth: false,
      body: {"email": email.trim()},
    );
    return (data["message"] ?? "Código reenviado.").toString();
  }

  @override
  Future<({String message, bool requiresCode})> forgotPassword({
    required String email,
  }) async {
    final data = await _api.request(
      "/api/auth/forgot-password",
      method: "POST",
      auth: false,
      body: {"email": email.trim()},
    );
    return (
      message: (data["message"] ?? "Revisa tu correo.").toString(),
      requiresCode: data["requiresCode"] == true,
    );
  }

  @override
  Future<String> verifyResetCode({
    required String email,
    required String code,
  }) async {
    final data = await _api.request(
      "/api/auth/verify-reset-code",
      method: "POST",
      auth: false,
      body: {"email": email.trim(), "code": code.trim()},
    );
    final token = data["resetToken"]?.toString();
    if (token == null || token.isEmpty) {
      throw AppException("Código inválido o expirado.");
    }
    return token;
  }

  @override
  Future<String> resetPassword({
    required String password,
    required String resetToken,
  }) async {
    final data = await _api.request(
      "/api/auth/reset-password",
      method: "POST",
      auth: false,
      body: {"password": password, "resetToken": resetToken},
    );
    return (data["message"] ?? "Contraseña actualizada.").toString();
  }

  @override
  Future<User> getMe() async {
    final data = await _api.request("/api/auth/me");
    final userJson = data["user"];
    if (userJson is! Map<String, dynamic>) {
      throw AppException("Sesión inválida.");
    }
    return User.fromJson(userJson);
  }
}
