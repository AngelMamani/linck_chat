import "../entities/user.dart";

abstract class AuthRepository {
  Future<({User user, String token})> login({
    required String email,
    required String password,
  });

  Future<({String message, String email, User? user, String? token})> register({
    required String name,
    required String username,
    required String email,
    required String password,
  });

  Future<({User user, String token})> verifyEmail({
    required String email,
    required String code,
  });

  Future<String> resendVerification({required String email});

  Future<({String message, bool requiresCode})> forgotPassword({
    required String email,
  });

  Future<String> verifyResetCode({
    required String email,
    required String code,
  });

  Future<String> resetPassword({
    required String password,
    required String resetToken,
  });

  Future<User> getMe();
}
