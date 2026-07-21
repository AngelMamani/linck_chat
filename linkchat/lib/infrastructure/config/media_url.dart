import "../config/app_config.dart";

/// Resuelve rutas relativas de avatar (`/uploads/...`) contra la API.
String? resolveMediaUrl(String? url) {
  if (url == null) return null;
  final trimmed = url.trim();
  if (trimmed.isEmpty) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (trimmed.startsWith("/")) {
    return "${AppConfig.apiBaseUrl}$trimmed";
  }
  return "${AppConfig.apiBaseUrl}/$trimmed";
}
