import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/theme/app_motion.dart';
import '../../core/theme/app_theme.dart';

/// Clean, modern search bar widget with customizable border radius,
/// theme-aware neutral surfaces, search icon, and built-in clear action.
class AppSearchBar extends StatefulWidget {
  final TextEditingController? controller;
  final String? initialValue;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final VoidCallback? onClear;
  final VoidCallback? onTap;
  final String hintText;
  final double height;
  final BorderRadiusGeometry borderRadius;
  final EdgeInsetsGeometry? margin;
  final EdgeInsetsGeometry? contentPadding;
  final Color? backgroundColor;
  final Color? borderColor;
  final bool readOnly;
  final bool autofocus;
  final FocusNode? focusNode;
  final Widget? leading;
  final Widget? trailing;
  final bool showClearButton;

  const AppSearchBar({
    super.key,
    this.controller,
    this.initialValue,
    this.onChanged,
    this.onSubmitted,
    this.onClear,
    this.onTap,
    this.hintText = "What's on your list?",
    this.height = 48.0,
    this.borderRadius = const BorderRadius.all(Radius.circular(28)),
    this.margin,
    this.contentPadding,
    this.backgroundColor,
    this.borderColor,
    this.readOnly = false,
    this.autofocus = false,
    this.focusNode,
    this.leading,
    this.trailing,
    this.showClearButton = true,
  });

  @override
  State<AppSearchBar> createState() => _AppSearchBarState();
}

class _AppSearchBarState extends State<AppSearchBar> {
  TextEditingController? _internalController;
  FocusNode? _internalFocusNode;

  TextEditingController get _effectiveController =>
      widget.controller ??
      (_internalController ??=
          TextEditingController(text: widget.initialValue));

  FocusNode get _effectiveFocusNode =>
      widget.focusNode ?? (_internalFocusNode ??= FocusNode());

  bool _hasText = false;
  bool _isFocused = false;

  @override
  void initState() {
    super.initState();
    _effectiveController.addListener(_handleTextChange);
    _effectiveFocusNode.addListener(_handleFocusChange);
    _hasText = _effectiveController.text.isNotEmpty;
    _isFocused = _effectiveFocusNode.hasFocus;
  }

  @override
  void didUpdateWidget(covariant AppSearchBar oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.controller != oldWidget.controller) {
      oldWidget.controller?.removeListener(_handleTextChange);
      _effectiveController.addListener(_handleTextChange);
      _hasText = _effectiveController.text.isNotEmpty;
    }
    if (widget.focusNode != oldWidget.focusNode) {
      oldWidget.focusNode?.removeListener(_handleFocusChange);
      _effectiveFocusNode.addListener(_handleFocusChange);
      _isFocused = _effectiveFocusNode.hasFocus;
    }
  }

  void _handleTextChange() {
    final hasText = _effectiveController.text.isNotEmpty;
    if (hasText != _hasText) {
      setState(() {
        _hasText = hasText;
      });
    }
  }

  void _handleFocusChange() {
    final isFocused = _effectiveFocusNode.hasFocus;
    if (isFocused != _isFocused) {
      setState(() {
        _isFocused = isFocused;
      });
    }
  }

  @override
  void dispose() {
    _effectiveController.removeListener(_handleTextChange);
    _effectiveFocusNode.removeListener(_handleFocusChange);
    _internalController?.dispose();
    _internalFocusNode?.dispose();
    super.dispose();
  }

  void _handleClear() {
    HapticFeedback.selectionClick();
    _effectiveController.clear();
    widget.onChanged?.call('');
    widget.onClear?.call();
    setState(() {
      _hasText = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = widget.backgroundColor ??
        (isDark ? AppTheme.darkSurfaceSubtle : AppTheme.lightCardBg);
    final baseBorder = widget.borderColor ?? AppTheme.border(isDark);
    final activeBorder = _isFocused ? AppTheme.primaryBlue : baseBorder;
    final textColor = AppTheme.textPrimary(isDark);
    final hintColor = AppTheme.textMuted(isDark);
    final iconColor = _isFocused
        ? AppTheme.primaryBlue
        : AppTheme.textSecondary(isDark);

    return AnimatedContainer(
      duration: AppMotion.duration(context, AppMotion.micro),
      curve: AppMotion.easeOut,
      margin: widget.margin,
      constraints: BoxConstraints(minHeight: widget.height),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: widget.borderRadius,
        border: Border.all(
          color: activeBorder,
          width: _isFocused ? 1.4 : 1.0,
        ),
        boxShadow: isDark
            ? null
            : [
                BoxShadow(
                  color: const Color(0xFF0F172A).withValues(alpha: 0.03),
                  blurRadius: 8,
                  offset: const Offset(0, 2),
                ),
              ],
      ),
      alignment: Alignment.center,
      child: TextField(
        controller: _effectiveController,
        focusNode: _effectiveFocusNode,
        readOnly: widget.readOnly,
        autofocus: widget.autofocus,
        onTap: widget.onTap,
        onChanged: (val) {
          widget.onChanged?.call(val);
        },
        onSubmitted: widget.onSubmitted,
        textAlignVertical: TextAlignVertical.center,
        style: TextStyle(
          color: textColor,
          fontSize: 14,
          fontWeight: FontWeight.w500,
        ),
        decoration: InputDecoration(
          isDense: true,
          hintText: widget.hintText,
          hintStyle: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w400,
            color: hintColor,
          ),
          prefixIcon: widget.leading ??
              Padding(
                padding: const EdgeInsets.only(left: 16, right: 10),
                child: Icon(
                  Icons.search_rounded,
                  size: 21,
                  color: iconColor,
                ),
              ),
          prefixIconConstraints: const BoxConstraints(
            minWidth: 48,
            minHeight: 48,
          ),
          suffixIcon: widget.trailing ??
              AnimatedSwitcher(
                duration: AppMotion.duration(context, AppMotion.micro),
                switchInCurve: AppMotion.easeOut,
                switchOutCurve: AppMotion.easeOut,
                transitionBuilder: (child, animation) => FadeTransition(
                  opacity: animation,
                  child: ScaleTransition(
                    scale: Tween<double>(begin: 0.85, end: 1.0).animate(
                      animation,
                    ),
                    child: child,
                  ),
                ),
                child: widget.showClearButton && _hasText
                    ? Semantics(
                        key: const ValueKey<String>('clear_visible'),
                        button: true,
                        label: 'Clear search',
                        child: GestureDetector(
                          key: const Key('search_clear_button'),
                          onTap: _handleClear,
                          child: Padding(
                            padding: const EdgeInsets.only(right: 14),
                            child: Icon(
                              Icons.close_rounded,
                              size: 18,
                              color: iconColor,
                            ),
                          ),
                        ),
                      )
                    : const SizedBox.shrink(
                        key: ValueKey<String>('clear_hidden'),
                      ),
              ),
          suffixIconConstraints: const BoxConstraints(
            minWidth: 44,
            minHeight: 44,
          ),
          border: InputBorder.none,
          enabledBorder: InputBorder.none,
          focusedBorder: InputBorder.none,
          contentPadding: widget.contentPadding ??
              const EdgeInsets.symmetric(
                vertical: 12,
                horizontal: 0,
              ),
        ),
      ),
    );
  }
}
