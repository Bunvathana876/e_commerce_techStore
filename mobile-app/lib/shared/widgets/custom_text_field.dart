import 'package:flutter/material.dart';
import '../../core/theme/app_motion.dart';
import '../../core/theme/app_theme.dart';

// Standard text input field with animated focus ring, live icon tint, theme support, and validation.
class CustomTextField extends StatefulWidget {
  final TextEditingController controller;
  final String label;
  final String? hint;
  final IconData prefixIcon;
  final Widget? suffixIcon;
  final bool obscureText;
  final TextInputType keyboardType;
  final String? Function(String?)? validator;
  final FocusNode? focusNode;
  final TextInputAction? textInputAction;
  final void Function(String)? onFieldSubmitted;
  final Iterable<String>? autofillHints;
  final bool autocorrect;
  final bool showLabelAbove;
  final TextStyle? labelStyle;
  final EdgeInsetsGeometry? contentPadding;

  const CustomTextField({
    super.key,
    required this.controller,
    required this.label,
    required this.prefixIcon,
    this.hint,
    this.suffixIcon,
    this.obscureText = false,
    this.keyboardType = TextInputType.text,
    this.validator,
    this.focusNode,
    this.textInputAction,
    this.onFieldSubmitted,
    this.autofillHints,
    this.autocorrect = true,
    this.showLabelAbove = true,
    this.labelStyle,
    this.contentPadding,
  });

  @override
  State<CustomTextField> createState() => _CustomTextFieldState();
}

class _CustomTextFieldState extends State<CustomTextField> {
  FocusNode? _internalFocusNode;
  bool _isFocused = false;

  FocusNode get _effectiveFocusNode =>
      widget.focusNode ?? (_internalFocusNode ??= FocusNode());

  @override
  void initState() {
    super.initState();
    _isFocused = _effectiveFocusNode.hasFocus;
    _effectiveFocusNode.addListener(_handleFocusChange);
  }

  @override
  void didUpdateWidget(covariant CustomTextField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.focusNode != widget.focusNode) {
      (oldWidget.focusNode ?? _internalFocusNode)?.removeListener(
        _handleFocusChange,
      );
      if (widget.focusNode != null) {
        _internalFocusNode?.dispose();
        _internalFocusNode = null;
      }
      _isFocused = _effectiveFocusNode.hasFocus;
      _effectiveFocusNode.addListener(_handleFocusChange);
    }
  }

  void _handleFocusChange() {
    if (!mounted) return;
    final hasFocus = _effectiveFocusNode.hasFocus;
    if (_isFocused != hasFocus) {
      setState(() => _isFocused = hasFocus);
    }
  }

  @override
  void dispose() {
    _effectiveFocusNode.removeListener(_handleFocusChange);
    _internalFocusNode?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    final microDuration = AppMotion.duration(context, AppMotion.micro);

    final fillColor = _isFocused
        ? AppTheme.cardBg(isDark)
        : (isDark ? AppTheme.darkCardBg : AppTheme.lightScaffoldBg);
    final borderColor = AppTheme.border(isDark);
    final textColor = AppTheme.textPrimary(isDark);
    final labelColor = _isFocused
        ? AppTheme.textPrimary(isDark)
        : AppTheme.textSecondary(isDark);
    final hintColor = AppTheme.textMuted(isDark);
    final iconColor = _isFocused
        ? AppTheme.primaryBlue
        : AppTheme.textMuted(isDark);
    final controlRadius = BorderRadius.circular(AppTheme.radiusMd);

    final inputField = AnimatedContainer(
      duration: microDuration,
      curve: AppMotion.easeOut,
      decoration: BoxDecoration(
        borderRadius: controlRadius,
        boxShadow: _isFocused
            ? [
                BoxShadow(
                  color: AppTheme.primaryBlue.withValues(
                    alpha: isDark ? 0.18 : 0.10,
                  ),
                  blurRadius: 0,
                  spreadRadius: 3,
                ),
              ]
            : null,
      ),
      child: TextFormField(
        controller: widget.controller,
        focusNode: _effectiveFocusNode,
        obscureText: widget.obscureText,
        keyboardType: widget.keyboardType,
        textInputAction: widget.textInputAction,
        onFieldSubmitted: widget.onFieldSubmitted,
        autofillHints: widget.autofillHints,
        autocorrect: widget.autocorrect,
        validator: widget.validator,
        style: TextStyle(
          fontSize: 15,
          color: textColor,
          fontWeight: FontWeight.w500,
        ),
        decoration: InputDecoration(
          labelText: widget.showLabelAbove
              ? null
              : (widget.label.isNotEmpty ? widget.label : null),
          hintText: widget.hint,
          hintStyle: TextStyle(
            color: hintColor,
            fontSize: 14.5,
            fontWeight: FontWeight.w400,
          ),
          prefixIcon: Icon(widget.prefixIcon, color: iconColor, size: 19),
          suffixIcon: widget.suffixIcon,
          filled: true,
          fillColor: fillColor,
          contentPadding:
              widget.contentPadding ??
              const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
          border: OutlineInputBorder(
            borderRadius: controlRadius,
            borderSide: BorderSide(color: borderColor, width: 1.0),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: controlRadius,
            borderSide: BorderSide(color: borderColor, width: 1.0),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: controlRadius,
            borderSide: const BorderSide(
              color: AppTheme.primaryBlue,
              width: 1.5,
            ),
          ),
          errorBorder: OutlineInputBorder(
            borderRadius: controlRadius,
            borderSide: const BorderSide(color: AppTheme.dangerRed, width: 1.0),
          ),
          focusedErrorBorder: OutlineInputBorder(
            borderRadius: controlRadius,
            borderSide: const BorderSide(color: AppTheme.dangerRed, width: 1.5),
          ),
        ),
      ),
    );

    if (widget.showLabelAbove && widget.label.isNotEmpty) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          AnimatedDefaultTextStyle(
            duration: microDuration,
            curve: AppMotion.easeOut,
            style:
                widget.labelStyle ??
                TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: labelColor,
                ),
            child: Text(widget.label),
          ),
          const SizedBox(height: 8),
          inputField,
        ],
      );
    }

    return inputField;
  }
}
