import "package:flutter/material.dart";

import "../theme/app_theme.dart";

class LinkChatLogo extends StatelessWidget {
  const LinkChatLogo({super.key, this.size = 48});

  final double size;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [AppTheme.teal, AppTheme.tealDark],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(size * 0.28),
          ),
          child: Icon(Icons.forum_rounded, color: Colors.white, size: size * 0.55),
        ),
        const SizedBox(width: 12),
        Text(
          "LinkChat",
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w800,
                letterSpacing: -0.5,
                color: Theme.of(context).colorScheme.onSurface,
              ),
        ),
      ],
    );
  }
}
