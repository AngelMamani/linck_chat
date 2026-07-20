import "package:flutter/foundation.dart";

import "../../domain/entities/user.dart";
import "../../domain/errors/app_exception.dart";
import "../composition/app_container.dart";

class SessionController extends ChangeNotifier {
  SessionController(this._container);

  final AppContainer _container;

  User? user;
  bool isBootstrapping = true;
  String? error;

  bool get isAuthenticated => user != null;

  Future<void> bootstrap() async {
    isBootstrapping = true;
    error = null;
    notifyListeners();

    try {
      user = await _container.restoreSession();
      if (user != null) {
        await _connectSocket();
      }
    } catch (e) {
      error = e.toString();
      user = null;
    } finally {
      isBootstrapping = false;
      notifyListeners();
    }
  }

  Future<void> _connectSocket() async {
    final current = user;
    if (current == null) return;
    await _container.chatSocket.connect();
    _container.chatSocket.joinUser(
      userId: current.id,
      username: current.username,
      avatarUrl: current.avatarUrl,
    );
  }

  Future<void> login({required String email, required String password}) async {
    error = null;
    notifyListeners();
    try {
      final result = await _container.authRepository.login(
        email: email,
        password: password,
      );
      await _container.saveSession(user: result.user, token: result.token);
      user = result.user;
      await _connectSocket();
      notifyListeners();
    } on AppException catch (e) {
      error = e.message;
      notifyListeners();
      rethrow;
    }
  }

  Future<void> completeAuth({required User nextUser, required String token}) async {
    await _container.saveSession(user: nextUser, token: token);
    user = nextUser;
    await _connectSocket();
    notifyListeners();
  }

  Future<void> refreshUser(User next) async {
    user = next;
    await _container.sessionStorage.saveUser(next);
    notifyListeners();
  }

  Future<void> logout() async {
    await _container.clearSession();
    user = null;
    notifyListeners();
  }
}
