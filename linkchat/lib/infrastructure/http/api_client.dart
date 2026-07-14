import "dart:convert";

import "package:flutter_secure_storage/flutter_secure_storage.dart";
import "package:http/http.dart" as http;
import "package:shared_preferences/shared_preferences.dart";

import "../../domain/entities/user.dart";
import "../../domain/errors/app_exception.dart";
import "../config/app_config.dart";

class TokenStorage {
  static const _tokenKey = "linkchat-auth-token";
  final FlutterSecureStorage _secure = const FlutterSecureStorage();

  Future<String?> getToken() => _secure.read(key: _tokenKey);

  Future<void> saveToken(String token) =>
      _secure.write(key: _tokenKey, value: token);

  Future<void> clearToken() => _secure.delete(key: _tokenKey);
}

class SessionStorage {
  static const _userKey = "linkchat-current-user";

  Future<User?> getUser() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_userKey);
    if (raw == null || raw.isEmpty) return null;
    return User.fromJson(jsonDecode(raw) as Map<String, dynamic>);
  }

  Future<void> saveUser(User user) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_userKey, jsonEncode(user.toJson()));
  }

  Future<void> clearUser() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_userKey);
  }
}

class ApiClient {
  ApiClient(this._tokenStorage);

  final TokenStorage _tokenStorage;
  final http.Client _http = http.Client();

  Uri _uri(String path, [Map<String, String>? query]) {
    return Uri.parse("${AppConfig.apiBaseUrl}$path").replace(queryParameters: query);
  }

  Future<Map<String, dynamic>> request(
    String path, {
    String method = "GET",
    Map<String, dynamic>? body,
    Map<String, String>? query,
    bool auth = true,
  }) async {
    final headers = <String, String>{
      "Content-Type": "application/json",
      "Accept": "application/json",
    };

    if (auth) {
      final token = await _tokenStorage.getToken();
      if (token != null && token.isNotEmpty) {
        headers["Authorization"] = "Bearer $token";
      }
    }

    final uri = _uri(path, query);
    late http.Response response;

    switch (method.toUpperCase()) {
      case "POST":
        response = await _http
            .post(uri, headers: headers, body: body == null ? null : jsonEncode(body))
            .timeout(const Duration(seconds: 45));
        break;
      case "PATCH":
        response = await _http
            .patch(uri, headers: headers, body: body == null ? null : jsonEncode(body))
            .timeout(const Duration(seconds: 45));
        break;
      case "DELETE":
        response = await _http
            .delete(uri, headers: headers)
            .timeout(const Duration(seconds: 45));
        break;
      default:
        response = await _http
            .get(uri, headers: headers)
            .timeout(const Duration(seconds: 45));
    }

    final decoded = response.body.isEmpty
        ? <String, dynamic>{}
        : jsonDecode(response.body) as Object?;

    final data = decoded is Map<String, dynamic> ? decoded : <String, dynamic>{"data": decoded};

    if (response.statusCode < 200 || response.statusCode >= 300) {
      final details = data["details"];
      throw AppException(
        (data["message"] ?? data["error"] ?? "Error de red (${response.statusCode})")
            .toString(),
        statusCode: response.statusCode,
        code: details is Map ? details["code"]?.toString() : null,
        details: details is Map<String, dynamic> ? details : null,
      );
    }

    return data;
  }
}
