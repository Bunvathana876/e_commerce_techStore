import 'package:flutter/material.dart';

/// Shared real-world motion tokens (custom physics-inspired curves & snappy durations).
///
/// Follows tactile design-engineering principles:
/// - Strong ease-out curves for immediate responsiveness
/// - Short UI durations (< 300ms for micro-interactions)
/// - Reduced-motion helper honoring accessibility settings everywhere
class AppMotion {
  AppMotion._();

  // Custom curves (snappier and more intentional than default easeInOut)
  static const Curve easeOut = Cubic(0.23, 1.0, 0.32, 1.0);
  static const Curve easeInOut = Cubic(0.77, 0.0, 0.175, 1.0);
  static const Curve easeDrawer = Cubic(0.32, 0.72, 0.0, 1.0);

  // Durations
  static const Duration press = Duration(milliseconds: 110);
  static const Duration release = Duration(milliseconds: 160);
  static const Duration micro = Duration(milliseconds: 180);
  static const Duration standard = Duration(milliseconds: 240);
  static const Duration routeEnter = Duration(milliseconds: 300);
  static const Duration routeExit = Duration(milliseconds: 240);
  static const Duration imageFade = Duration(milliseconds: 180);

  static bool reduceMotion(BuildContext context) =>
      MediaQuery.maybeDisableAnimationsOf(context) ?? false;

  static Duration duration(BuildContext context, Duration base) =>
      reduceMotion(context) ? Duration.zero : base;
}

/// Smooth vertical digit/price switcher for quantities, counts, and totals.
class AnimatedValueText extends StatelessWidget {
  final String text;
  final TextStyle? style;
  final Key? textKey;
  final TextAlign? textAlign;
  final int? maxLines;
  final TextOverflow? overflow;

  const AnimatedValueText(
    this.text, {
    super.key,
    this.style,
    this.textKey,
    this.textAlign,
    this.maxLines,
    this.overflow,
  });

  @override
  Widget build(BuildContext context) {
    final dur = AppMotion.duration(context, AppMotion.micro);
    return AnimatedSwitcher(
      duration: dur,
      switchInCurve: AppMotion.easeOut,
      switchOutCurve: AppMotion.easeOut,
      transitionBuilder: (child, animation) {
        if (dur == Duration.zero) return child;
        final slide = Tween<Offset>(
          begin: const Offset(0, 0.22),
          end: Offset.zero,
        ).animate(animation);
        return FadeTransition(
          opacity: animation,
          child: SlideTransition(position: slide, child: child),
        );
      },
      child: Text(
        text,
        key: textKey != null
            ? ValueKey<String>('${textKey.toString()}_$text')
            : ValueKey<String>(text),
        style: style,
        textAlign: textAlign,
        maxLines: maxLines,
        overflow: overflow,
      ),
    );
  }
}
