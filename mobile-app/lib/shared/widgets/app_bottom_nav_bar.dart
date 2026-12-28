import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/theme/app_motion.dart';
import '../../core/theme/app_theme.dart';

/// Navigation item model for [AppBottomNavBar].
class AppNavItem {
  final String label;
  final IconData activeIcon;
  final IconData inactiveIcon;
  final int badgeCount;

  const AppNavItem({
    required this.label,
    required this.activeIcon,
    required this.inactiveIcon,
    this.badgeCount = 0,
  });
}

/// Premium, compact, floating-style bottom navigation bar.
///
/// Features a rounded outer container (~28px border radius), subtle border,
/// gentle elevation, soft-blue active state background, consistent icon sizing,
/// and smooth transitions respecting reduced-motion accessibility settings.
class AppBottomNavBar extends StatelessWidget {
  final int currentIndex;
  final ValueChanged<int> onTap;
  final List<AppNavItem> items;
  final double borderRadius;
  final double horizontalMargin;
  final double height;
  final Color? backgroundColor;
  final Color? borderColor;
  final Color activeColor;
  final Color? inactiveColor;
  final Duration animationDuration;

  const AppBottomNavBar({
    super.key,
    required this.currentIndex,
    required this.onTap,
    required this.items,
    this.borderRadius = 28.0,
    this.horizontalMargin = 16.0,
    this.height = 62.0,
    this.backgroundColor,
    this.borderColor,
    this.activeColor = AppTheme.primaryBlue,
    this.inactiveColor,
    this.animationDuration = const Duration(milliseconds: 180),
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final disableAnimations =
        MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    final animDuration =
        disableAnimations ? Duration.zero : animationDuration;

    final bg = backgroundColor ?? AppTheme.cardBg(isDark);
    final border = borderColor ?? AppTheme.border(isDark);
    final inactive = inactiveColor ?? AppTheme.textMuted(isDark);

    return SafeArea(
      top: false,
      bottom: true,
      minimum: const EdgeInsets.only(bottom: 10),
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: horizontalMargin),
        child: Container(
          height: height,
          padding: const EdgeInsets.symmetric(horizontal: 6),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(borderRadius),
            border: Border.all(color: border, width: 1.0),
            boxShadow: isDark
                ? null
                : [
                    BoxShadow(
                      color: const Color(0xFF0F172A).withValues(alpha: 0.06),
                      blurRadius: 16,
                      offset: const Offset(0, 4),
                    ),
                    BoxShadow(
                      color: const Color(0xFF0F172A).withValues(alpha: 0.02),
                      blurRadius: 2,
                      offset: const Offset(0, 1),
                    ),
                  ],
          ),
          child: Row(
            children: List.generate(items.length, (index) {
              final item = items[index];
              final isSelected = index == currentIndex;

              return Expanded(
                child: _buildTabItem(
                  context: context,
                  index: index,
                  item: item,
                  isSelected: isSelected,
                  isDark: isDark,
                  activeColor: activeColor,
                  inactiveColor: inactive,
                  animDuration: animDuration,
                ),
              );
            }),
          ),
        ),
      ),
    );
  }

  Widget _buildTabItem({
    required BuildContext context,
    required int index,
    required AppNavItem item,
    required bool isSelected,
    required bool isDark,
    required Color activeColor,
    required Color inactiveColor,
    required Duration animDuration,
  }) {
    return Semantics(
      button: true,
      selected: isSelected,
      label: item.badgeCount > 0
          ? '${item.label}, ${item.badgeCount} items'
          : item.label,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () {
          if (!isSelected) {
            HapticFeedback.selectionClick();
          }
          onTap(index);
        },
        child: Center(
          child: AnimatedContainer(
            duration: animDuration,
            curve: AppMotion.easeOut,
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6.0),
            decoration: BoxDecoration(
              color: isSelected
                  ? activeColor.withValues(alpha: isDark ? 0.18 : 0.10)
                  : Colors.transparent,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                AnimatedScale(
                  scale: isSelected ? 1.05 : 0.96,
                  duration: animDuration,
                  curve: AppMotion.easeOut,
                  child: _buildIconWithBadge(
                    item,
                    isSelected,
                    activeColor,
                    inactiveColor,
                    isDark,
                    animDuration,
                  ),
                ),
                const SizedBox(height: 3),
                AnimatedDefaultTextStyle(
                  duration: animDuration,
                  curve: AppMotion.easeOut,
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                    color: isSelected ? activeColor : inactiveColor,
                    letterSpacing: -0.2,
                  ),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(
                      item.label,
                      maxLines: 1,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildIconWithBadge(
    AppNavItem item,
    bool isSelected,
    Color activeColor,
    Color inactiveColor,
    bool isDark,
    Duration animDuration,
  ) {
    final iconWidget = Icon(
      isSelected ? item.activeIcon : item.inactiveIcon,
      size: 22.5,
      color: isSelected ? activeColor : inactiveColor,
    );

    if (item.badgeCount <= 0) {
      return iconWidget;
    }

    final badgeText = item.badgeCount > 99 ? '99+' : '${item.badgeCount}';

    return Stack(
      clipBehavior: Clip.none,
      children: [
        iconWidget,
        Positioned(
          top: -3,
          right: -7,
          child: AnimatedSwitcher(
            duration: animDuration,
            switchInCurve: AppMotion.easeOut,
            transitionBuilder: (child, animation) => FadeTransition(
              opacity: animation,
              child: ScaleTransition(
                scale: Tween<double>(begin: 0.85, end: 1.0).animate(animation),
                child: child,
              ),
            ),
            child: Container(
              key: ValueKey<String>(badgeText),
              padding: const EdgeInsets.symmetric(horizontal: 3.5, vertical: 1),
              constraints: const BoxConstraints(minWidth: 14, minHeight: 14),
              decoration: BoxDecoration(
                color: AppTheme.dangerRed,
                borderRadius: BorderRadius.circular(7),
                border: Border.all(
                  color: AppTheme.cardBg(isDark),
                  width: 1.5,
                ),
              ),
              child: Text(
                badgeText,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 8.5,
                  fontWeight: FontWeight.w700,
                  fontFeatures: AppTheme.tabularFigures,
                  color: Colors.white,
                  height: 1,
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
