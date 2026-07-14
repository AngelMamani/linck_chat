/// Configuración de entorno del cliente móvil LinkChat.
class AppConfig {
  AppConfig._();

  /// Backend + Socket.IO (Render).
  static const String apiBaseUrl = String.fromEnvironment(
    "API_URL",
    defaultValue: "https://linck-chat.onrender.com",
  );

  static const String socketUrl = String.fromEnvironment(
    "SOCKET_URL",
    defaultValue: "https://linck-chat.onrender.com",
  );

  static const String appName = "LinkChat";
}
