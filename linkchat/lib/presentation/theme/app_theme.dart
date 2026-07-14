import "package:flutter/material.dart";

class AppTheme {
  static const Color teal = Color(0xFF14B8A6);
  static const Color tealDark = Color(0xFF0F766E);
  static const Color ink = Color(0xFF0F172A);
  static const Color mist = Color(0xFFF1F5F9);

  static ThemeData light() {
    const scheme = ColorScheme.light(
      primary: tealDark,
      onPrimary: Colors.white,
      secondary: teal,
      onSecondary: Colors.white,
      surface: Colors.white,
      onSurface: ink,
      onSurfaceVariant: Color(0xFF64748B),
      outline: Color(0xFFCBD5E1),
      error: Color(0xFFDC2626),
      onError: Colors.white,
      surfaceContainerHighest: Color(0xFFE2E8F0),
    );

    return _base(scheme, scaffold: mist, appBarBg: Colors.white);
  }

  static ThemeData dark() {
    const scheme = ColorScheme.dark(
      primary: teal,
      onPrimary: Color(0xFF042F2E),
      secondary: Color(0xFF5EEAD4),
      onSecondary: Color(0xFF042F2E),
      surface: Color(0xFF1E293B),
      onSurface: Color(0xFFF8FAFC),
      onSurfaceVariant: Color(0xFF94A3B8),
      outline: Color(0xFF475569),
      error: Color(0xFFF87171),
      onError: Color(0xFF450A0A),
      surfaceContainerHighest: Color(0xFF334155),
    );

    return _base(
      scheme,
      scaffold: const Color(0xFF0B1220),
      appBarBg: const Color(0xFF111827),
    );
  }

  static ThemeData _base(
    ColorScheme scheme, {
    required Color scaffold,
    required Color appBarBg,
  }) {
    final isDark = scheme.brightness == Brightness.dark;

    return ThemeData(
      useMaterial3: true,
      brightness: scheme.brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: scaffold,
      canvasColor: scaffold,
      dividerColor: scheme.outline.withValues(alpha: 0.5),
      appBarTheme: AppBarTheme(
        centerTitle: false,
        elevation: 0,
        scrolledUnderElevation: 0,
        backgroundColor: appBarBg,
        foregroundColor: scheme.onSurface,
        titleTextStyle: TextStyle(
          color: scheme.onSurface,
          fontSize: 18,
          fontWeight: FontWeight.w700,
        ),
        iconTheme: IconThemeData(color: scheme.onSurface),
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        color: scheme.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(color: scheme.outline.withValues(alpha: isDark ? 0.45 : 0.35)),
        ),
      ),
      listTileTheme: ListTileThemeData(
        iconColor: scheme.onSurfaceVariant,
        textColor: scheme.onSurface,
        subtitleTextStyle: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: appBarBg,
        indicatorColor: scheme.primary.withValues(alpha: 0.2),
        labelTextStyle: WidgetStatePropertyAll(
          TextStyle(color: scheme.onSurface, fontSize: 12, fontWeight: FontWeight.w600),
        ),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return IconThemeData(
            color: selected ? scheme.primary : scheme.onSurfaceVariant,
          );
        }),
      ),
      drawerTheme: DrawerThemeData(backgroundColor: scheme.surface),
      dialogTheme: DialogThemeData(
        backgroundColor: scheme.surface,
        titleTextStyle: TextStyle(
          color: scheme.onSurface,
          fontSize: 18,
          fontWeight: FontWeight.w700,
        ),
        contentTextStyle: TextStyle(color: scheme.onSurfaceVariant),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: isDark ? const Color(0xFF0F172A) : Colors.white,
        hintStyle: TextStyle(color: scheme.onSurfaceVariant),
        labelStyle: TextStyle(color: scheme.onSurfaceVariant),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: scheme.outline),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: scheme.primary, width: 1.5),
        ),
      ),
      textTheme: TextTheme(
        bodyLarge: TextStyle(color: scheme.onSurface),
        bodyMedium: TextStyle(color: scheme.onSurface),
        bodySmall: TextStyle(color: scheme.onSurfaceVariant),
        titleLarge: TextStyle(color: scheme.onSurface, fontWeight: FontWeight.w700),
        titleMedium: TextStyle(color: scheme.onSurface, fontWeight: FontWeight.w700),
        titleSmall: TextStyle(color: scheme.onSurface, fontWeight: FontWeight.w600),
        headlineSmall: TextStyle(color: scheme.onSurface, fontWeight: FontWeight.w700),
        labelLarge: TextStyle(color: scheme.onSurface),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: scheme.primary,
          foregroundColor: scheme.onPrimary,
          minimumSize: const Size(64, 44),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: scheme.onSurface,
          side: BorderSide(color: scheme.outline),
          minimumSize: const Size(64, 44),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(foregroundColor: scheme.primary),
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: isDark ? const Color(0xFF334155) : ink,
        contentTextStyle: const TextStyle(color: Colors.white),
      ),
      floatingActionButtonTheme: FloatingActionButtonThemeData(
        backgroundColor: scheme.primary,
        foregroundColor: scheme.onPrimary,
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(color: scheme.primary),
      iconTheme: IconThemeData(color: scheme.onSurface),
    );
  }
}

extension LinkChatColors on BuildContext {
  ColorScheme get colors => Theme.of(this).colorScheme;

  Color get bubbleMine => colors.primary.withValues(alpha: 0.22);

  Color get bubbleOther =>
      Theme.of(this).brightness == Brightness.dark
          ? const Color(0xFF334155)
          : Colors.white;

  Color get bubbleBorder => colors.outline.withValues(alpha: 0.5);

  Color get mutedText => colors.onSurfaceVariant;

  Color get bannerInfoBg =>
      Theme.of(this).brightness == Brightness.dark
          ? const Color(0xFF134E4A)
          : const Color(0xFFCCFBF1);

  Color get bannerInfoFg =>
      Theme.of(this).brightness == Brightness.dark
          ? const Color(0xFF99F6E4)
          : const Color(0xFF115E59);

  Color get bannerErrorBg =>
      Theme.of(this).brightness == Brightness.dark
          ? const Color(0xFF7F1D1D)
          : const Color(0xFFFEF2F2);

  Color get bannerErrorFg =>
      Theme.of(this).brightness == Brightness.dark
          ? const Color(0xFFFECACA)
          : const Color(0xFF991B1B);
}
