import 'package:flutter/material.dart';
import '../theme/app_motion.dart';

/// Native-feeling iOS/retail slide transition with strong ease-out deceleration,
/// subtle secondary parallax shift, and automatic Reduce Motion fallback.
class SmoothPageRoute<T> extends PageRouteBuilder<T> {
  final Widget page;

  SmoothPageRoute({required this.page})
    : super(
        pageBuilder: (context, animation, secondaryAnimation) => page,
        transitionDuration: AppMotion.routeEnter,
        reverseTransitionDuration: AppMotion.routeExit,
        transitionsBuilder: (context, animation, secondaryAnimation, child) {
          if (AppMotion.reduceMotion(context)) {
            return FadeTransition(opacity: animation, child: child);
          }

          final primaryCurve = CurvedAnimation(
            parent: animation,
            curve: AppMotion.easeDrawer,
            reverseCurve: AppMotion.easeOut,
          );
          final secondaryCurve = CurvedAnimation(
            parent: secondaryAnimation,
            curve: AppMotion.easeDrawer,
            reverseCurve: AppMotion.easeOut,
          );

          // Outgoing screen shifts subtly left for real spatial depth
          return SlideTransition(
            position: Tween<Offset>(
              begin: Offset.zero,
              end: const Offset(-0.14, 0.0),
            ).animate(secondaryCurve),
            child: SlideTransition(
              position: Tween<Offset>(
                begin: const Offset(1.0, 0.0),
                end: Offset.zero,
              ).animate(primaryCurve),
              child: DecoratedBox(
                decoration: BoxDecoration(
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.10),
                      blurRadius: 20,
                      offset: const Offset(-4, 0),
                    ),
                  ],
                ),
                child: child,
              ),
            ),
          );
        },
      );
}

// Instant page route without transition
class NoAnimationPageRoute<T> extends PageRouteBuilder<T> {
  final Widget page;

  NoAnimationPageRoute({required this.page})
    : super(
        pageBuilder: (context, animation, secondaryAnimation) => page,
        transitionDuration: Duration.zero,
        reverseTransitionDuration: Duration.zero,
      );
}
