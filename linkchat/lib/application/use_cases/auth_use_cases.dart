import "../../domain/entities/user.dart";
import "../../domain/repositories/auth_repository.dart";

class LoginUseCase {
  LoginUseCase(this._authRepository);
  final AuthRepository _authRepository;

  Future<({User user, String token})> execute({
    required String email,
    required String password,
  }) {
    return _authRepository.login(email: email, password: password);
  }
}

class RegisterUseCase {
  RegisterUseCase(this._authRepository);
  final AuthRepository _authRepository;

  Future<({String message, String email, User? user, String? token})> execute({
    required String name,
    required String username,
    required String email,
    required String password,
  }) {
    return _authRepository.register(
      name: name,
      username: username,
      email: email,
      password: password,
    );
  }
}
