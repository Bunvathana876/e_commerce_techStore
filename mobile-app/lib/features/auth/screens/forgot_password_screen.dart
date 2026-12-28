import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../../../core/theme/app_motion.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/utils/validators.dart';
import '../../../shared/widgets/app_logo.dart';
import '../../../shared/widgets/bouncing_button.dart';
import '../providers/auth_provider.dart';

/// Account recovery screen backed by real SMTP / SendGrid password reset endpoints.
class ForgotPasswordScreen extends StatefulWidget {
  final String? initialToken;

  const ForgotPasswordScreen({super.key, this.initialToken});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _requestFormKey = GlobalKey<FormState>();
  final _resetFormKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _tokenController = TextEditingController();
  final _newPasswordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();

  bool _tokenStep = false;
  bool _obscurePassword = true;
  String? _statusMessage;

  @override
  void initState() {
    super.initState();
    final initialToken = widget.initialToken?.trim();
    if (initialToken != null && initialToken.isNotEmpty) {
      _tokenController.text = initialToken;
      _tokenStep = true;
    }
  }

  @override
  void dispose() {
    _emailController.dispose();
    _tokenController.dispose();
    _newPasswordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  Future<void> _handleSendResetLink() async {
    if (!(_requestFormKey.currentState?.validate() ?? false)) return;
    final authProvider = context.read<AuthProvider>();
    final result = await authProvider.requestPasswordReset(
      _emailController.text.trim(),
    );
    if (!mounted) return;

    if (result != null) {
      String message =
          result['message']?.toString() ??
          'If an account exists for that email, password reset instructions have been sent.';
      final devResetUrl = result['reset_url']?.toString();
      if (devResetUrl != null && devResetUrl.isNotEmpty) {
        final parsed = Uri.tryParse(devResetUrl);
        final tokenParam = parsed?.queryParameters['token'];
        if (tokenParam != null && tokenParam.isNotEmpty) {
          _tokenController.text = tokenParam;
        }
      }
      setState(() {
        _statusMessage = message;
        _tokenStep = true;
      });
    } else if (authProvider.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(authProvider.errorMessage!),
          backgroundColor: const Color(0xFFEF4444),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  Future<void> _handleConfirmReset() async {
    if (!(_resetFormKey.currentState?.validate() ?? false)) return;
    final authProvider = context.read<AuthProvider>();
    final ok = await authProvider.confirmPasswordReset(
      token: _tokenController.text.trim(),
      newPassword: _newPasswordController.text,
    );
    if (!mounted) return;

    if (ok) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Password updated successfully. Sign in with your new password.',
          ),
          backgroundColor: Color(0xFF10B981),
          behavior: SnackBarBehavior.floating,
        ),
      );
      Navigator.of(context).pop();
    } else if (authProvider.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(authProvider.errorMessage!),
          backgroundColor: const Color(0xFFEF4444),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  InputDecoration _inputDecoration({
    required bool isDark,
    required String label,
    String? hint,
    required IconData prefixIcon,
    Widget? suffixIcon,
  }) {
    final radius = BorderRadius.circular(AppTheme.radiusMd);
    final borderColor = AppTheme.border(isDark);
    return InputDecoration(
      labelText: label,
      hintText: hint,
      prefixIcon: Icon(prefixIcon, color: AppTheme.textMuted(isDark), size: 19),
      suffixIcon: suffixIcon,
      filled: true,
      fillColor: AppTheme.cardBg(isDark),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
      border: OutlineInputBorder(
        borderRadius: radius,
        borderSide: BorderSide(color: borderColor, width: 1.0),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: radius,
        borderSide: BorderSide(color: borderColor, width: 1.0),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: radius,
        borderSide: const BorderSide(color: AppTheme.primaryBlue, width: 1.5),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: radius,
        borderSide: const BorderSide(color: AppTheme.dangerRed, width: 1.0),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: radius,
        borderSide: const BorderSide(color: AppTheme.dangerRed, width: 1.5),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final authProvider = context.watch<AuthProvider>();

    return Scaffold(
      backgroundColor: AppTheme.scaffoldBg(isDark),
      body: SafeArea(
        child: SingleChildScrollView(
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          physics: const BouncingScrollPhysics(),
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  BouncingButton(
                    onTap: () => Navigator.of(context).maybePop(),
                    child: Container(
                      width: 44,
                      height: 44,
                      decoration: AppTheme.iconCircleDecoration(isDark),
                      alignment: Alignment.center,
                      child: Icon(
                        Icons.arrow_back_ios_new_rounded,
                        size: 16,
                        color: AppTheme.textPrimary(isDark),
                      ),
                    ),
                  ),
                  const AppLogo(size: 40, borderRadius: 11),
                ],
              ),
              const SizedBox(height: 24),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppTheme.brandSoft(isDark),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(
                    color: AppTheme.primaryBlue.withValues(alpha: 0.2),
                  ),
                ),
                child: const Icon(
                  Icons.lock_reset_rounded,
                  color: AppTheme.primaryBlue,
                  size: 26,
                ),
              ),
              const SizedBox(height: 16),
              Text(
                _tokenStep ? 'Enter Reset Code & Password' : 'Forgot Password?',
                style: TextStyle(
                  fontSize: 26,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.5,
                  color: AppTheme.textPrimary(isDark),
                ),
              ),
              const SizedBox(height: 6),
              Text(
                _tokenStep
                    ? 'Paste the single-use reset token from your email and choose a strong new password.'
                    : 'Enter your registered email address to receive a single-use password reset link.',
                style: TextStyle(
                  fontSize: 14,
                  height: 1.45,
                  color: AppTheme.textSecondary(isDark),
                ),
              ),
              if (_statusMessage != null) ...[
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppTheme.successSoft(isDark),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: AppTheme.successGreen.withValues(alpha: 0.35),
                    ),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.mark_email_read_outlined,
                        color: AppTheme.successGreen,
                        size: 20,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          _statusMessage!,
                          style: TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w600,
                            color: isDark
                                ? const Color(0xFFA7F3D0)
                                : const Color(0xFF065F46),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 24),
              AnimatedSwitcher(
                duration: AppMotion.duration(context, AppMotion.standard),
                switchInCurve: AppMotion.easeOut,
                switchOutCurve: AppMotion.easeOut,
                child: !_tokenStep
                    ? Form(
                        key: _requestFormKey,
                        child: Column(
                          key: const ValueKey('request-step'),
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            TextFormField(
                              key: const Key('forgot_password_email_field'),
                              controller: _emailController,
                              keyboardType: TextInputType.emailAddress,
                              validator: Validators.email,
                              decoration: _inputDecoration(
                                isDark: isDark,
                                label: 'Email Address',
                                hint: 'you@example.com',
                                prefixIcon: Icons.email_outlined,
                              ),
                            ),
                            const SizedBox(height: 20),
                            BouncingButton(
                              key: const Key('send_reset_link_button'),
                              onTap: authProvider.isLoading
                                  ? null
                                  : _handleSendResetLink,
                              child: Container(
                                height: 52,
                                decoration: AppTheme.primaryButtonDecoration(
                                  isDark,
                                  disabled: authProvider.isLoading,
                                ),
                                alignment: Alignment.center,
                                child: authProvider.isLoading
                                    ? const SizedBox(
                                        width: 22,
                                        height: 22,
                                        child: CircularProgressIndicator(
                                          strokeWidth: 2.5,
                                          color: Colors.white,
                                        ),
                                      )
                                    : const Text(
                                        'Send Reset Instructions',
                                        style: TextStyle(
                                          color: Colors.white,
                                          fontSize: 15,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                              ),
                            ),
                            const SizedBox(height: 12),
                            TextButton(
                              key: const Key('switch_to_token_step_button'),
                              onPressed: () {
                                HapticFeedback.selectionClick();
                                setState(() => _tokenStep = true);
                              },
                              child: const Text(
                                'Already have a reset token? Enter it now',
                              ),
                            ),
                          ],
                        ),
                      )
                    : Form(
                        key: _resetFormKey,
                        child: Column(
                          key: const ValueKey('confirm-step'),
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            TextFormField(
                              key: const Key('reset_token_field'),
                              controller: _tokenController,
                              validator: (val) =>
                                  (val == null || val.trim().isEmpty)
                                  ? 'Enter the reset token from your email'
                                  : null,
                              decoration: _inputDecoration(
                                isDark: isDark,
                                label: 'Reset Token',
                                hint: 'Paste token from reset link',
                                prefixIcon: Icons.vpn_key_outlined,
                              ),
                            ),
                            const SizedBox(height: 14),
                            TextFormField(
                              key: const Key('new_password_field'),
                              controller: _newPasswordController,
                              obscureText: _obscurePassword,
                              validator: (val) {
                                if (val == null || val.length < 8) {
                                  return 'Password must be at least 8 characters';
                                }
                                return null;
                              },
                              decoration: _inputDecoration(
                                isDark: isDark,
                                label: 'New Password',
                                prefixIcon: Icons.lock_outline,
                                suffixIcon: IconButton(
                                  onPressed: () {
                                    HapticFeedback.selectionClick();
                                    setState(
                                      () =>
                                          _obscurePassword = !_obscurePassword,
                                    );
                                  },
                                  icon: Icon(
                                    _obscurePassword
                                        ? Icons.visibility_off_outlined
                                        : Icons.visibility_outlined,
                                    color: AppTheme.textMuted(isDark),
                                    size: 20,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 14),
                            TextFormField(
                              key: const Key('confirm_new_password_field'),
                              controller: _confirmPasswordController,
                              obscureText: _obscurePassword,
                              validator: (val) {
                                if (val != _newPasswordController.text) {
                                  return 'Passwords do not match';
                                }
                                return null;
                              },
                              decoration: _inputDecoration(
                                isDark: isDark,
                                label: 'Confirm New Password',
                                prefixIcon: Icons.lock_reset_outlined,
                              ),
                            ),
                            const SizedBox(height: 20),
                            BouncingButton(
                              key: const Key('confirm_reset_password_button'),
                              onTap: authProvider.isLoading
                                  ? null
                                  : _handleConfirmReset,
                              child: Container(
                                height: 52,
                                decoration: AppTheme.primaryButtonDecoration(
                                  isDark,
                                  disabled: authProvider.isLoading,
                                ),
                                alignment: Alignment.center,
                                child: authProvider.isLoading
                                    ? const SizedBox(
                                        width: 22,
                                        height: 22,
                                        child: CircularProgressIndicator(
                                          strokeWidth: 2.5,
                                          color: Colors.white,
                                        ),
                                      )
                                    : const Text(
                                        'Update Password',
                                        style: TextStyle(
                                          color: Colors.white,
                                          fontSize: 15,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                              ),
                            ),
                            const SizedBox(height: 12),
                            TextButton(
                              onPressed: () {
                                HapticFeedback.selectionClick();
                                setState(() => _tokenStep = false);
                              },
                              child: const Text(
                                'Need a new email? Request reset again',
                              ),
                            ),
                          ],
                        ),
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
