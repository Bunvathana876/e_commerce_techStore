import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../../../../core/constants/api_endpoints.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/theme/app_motion.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/bouncing_button.dart';
import '../providers/theme_provider.dart';

// Settings screen for managing theme, notifications, language, and currency.
class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  // Local settings form state
  String _selectedLanguage = 'English';
  String _selectedCurrency = 'USD (\$)';
  bool _orderNotifications = true;
  bool _promoNotifications = false;

  @override
  Widget build(BuildContext context) {
    final themeProvider = context.watch<ThemeProvider>();
    final isDark = themeProvider.isDarkMode;
    final cardBg = AppTheme.cardBg(isDark);
    final borderColor = AppTheme.subtleBorder(isDark);
    final titleColor = AppTheme.textPrimary(isDark);
    final subColor = AppTheme.textMuted(isDark);

    return Scaffold(
      backgroundColor: AppTheme.scaffoldBg(isDark),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 32),
          children: [
            // Top Custom App Bar
            Row(
              children: [
                BouncingButton(
                  onTap: () => Navigator.pop(context),
                  child: Container(
                    width: 44,
                    height: 44,
                    decoration: AppTheme.iconCircleDecoration(isDark),
                    alignment: Alignment.center,
                    child: Icon(
                      Icons.arrow_back_ios_new_rounded,
                      size: 16,
                      color: titleColor,
                    ),
                  ),
                ),
                const SizedBox(width: 14),
                Text(
                  'App Settings',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: titleColor,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),

            // Appearance and display
            _buildSectionTitle('Appearance', titleColor),
            const SizedBox(height: 8),
            _buildCardGroup(
              cardBg: cardBg,
              borderColor: borderColor,
              children: [
                // Dark Mode Toggle
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 4,
                  ),
                  leading: Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      color: AppTheme.surfaceSubtle(isDark),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    alignment: Alignment.center,
                    child: AnimatedSwitcher(
                      duration: AppMotion.duration(context, AppMotion.micro),
                      switchInCurve: AppMotion.easeOut,
                      switchOutCurve: AppMotion.easeOut,
                      transitionBuilder: (child, anim) => FadeTransition(
                        opacity: anim,
                        child: ScaleTransition(
                          scale: Tween<double>(begin: 0.82, end: 1.0)
                              .animate(anim),
                          child: child,
                        ),
                      ),
                      child: Icon(
                        isDark
                            ? Icons.dark_mode_rounded
                            : Icons.light_mode_rounded,
                        key: ValueKey<bool>(isDark),
                        color: AppTheme.textSecondary(isDark),
                        size: 19,
                      ),
                    ),
                  ),
                  title: Text(
                    'Dark Theme',
                    style: TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w700,
                      color: titleColor,
                    ),
                  ),
                  subtitle: Text(
                    isDark ? 'Dark mode enabled' : 'Light mode enabled',
                    style: TextStyle(fontSize: 12, color: subColor),
                  ),
                  trailing: Switch.adaptive(
                    value: isDark,
                    activeTrackColor: AppTheme.primaryBlue,
                    onChanged: (val) {
                      HapticFeedback.selectionClick();
                      themeProvider.toggleTheme(val);
                    },
                  ),
                ),
              ],
            ),
            const SizedBox(height: 22),

            // Regional and currency
            _buildSectionTitle('Regional & Currency', titleColor),
            const SizedBox(height: 8),
            _buildCardGroup(
              cardBg: cardBg,
              borderColor: borderColor,
              children: [
                // Language
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 4,
                  ),
                  leading: Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      color: AppTheme.surfaceSubtle(isDark),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      Icons.language_rounded,
                      color: AppTheme.textSecondary(isDark),
                      size: 19,
                    ),
                  ),
                  title: Text(
                    'Language',
                    style: TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w600,
                      color: titleColor,
                    ),
                  ),
                  trailing: DropdownButton<String>(
                    value: _selectedLanguage,
                    dropdownColor: cardBg,
                    underline: const SizedBox.shrink(),
                    icon: const Icon(Icons.arrow_drop_down_rounded),
                    items: const [
                      DropdownMenuItem(
                        value: 'English',
                        child: Text('English'),
                      ),
                      DropdownMenuItem(
                        value: 'Khmer',
                        child: Text('ភាសាខ្មែរ'),
                      ),
                    ],
                    onChanged: (val) {
                      if (val != null) {
                        HapticFeedback.selectionClick();
                        setState(() => _selectedLanguage = val);
                      }
                    },
                  ),
                ),
                Divider(height: 1, indent: 56, color: borderColor),

                // Currency
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 4,
                  ),
                  leading: Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      color: AppTheme.surfaceSubtle(isDark),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      Icons.attach_money_rounded,
                      color: AppTheme.textSecondary(isDark),
                      size: 19,
                    ),
                  ),
                  title: Text(
                    'Currency',
                    style: TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w700,
                      color: titleColor,
                    ),
                  ),
                  trailing: DropdownButton<String>(
                    value: _selectedCurrency,
                    dropdownColor: cardBg,
                    underline: const SizedBox.shrink(),
                    icon: const Icon(Icons.arrow_drop_down_rounded),
                    items: const [
                      DropdownMenuItem(
                        value: 'USD (\$)',
                        child: Text('USD (\$)'),
                      ),
                      DropdownMenuItem(
                        value: 'KHR (៛)',
                        child: Text('KHR (៛)'),
                      ),
                    ],
                    onChanged: (val) {
                      if (val != null) {
                        HapticFeedback.selectionClick();
                        setState(() => _selectedCurrency = val);
                      }
                    },
                  ),
                ),
              ],
            ),
            const SizedBox(height: 22),

            // Notification preferences
            _buildSectionTitle('Notifications', titleColor),
            const SizedBox(height: 8),
            _buildCardGroup(
              cardBg: cardBg,
              borderColor: borderColor,
              children: [
                SwitchListTile.adaptive(
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 2,
                  ),
                  title: Text(
                    'Order Updates',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: titleColor,
                    ),
                  ),
                  subtitle: Text(
                    'Tracking and delivery alerts',
                    style: TextStyle(fontSize: 12, color: subColor),
                  ),
                  value: _orderNotifications,
                  activeTrackColor: AppTheme.primaryBlue,
                  onChanged: (val) {
                    HapticFeedback.selectionClick();
                    setState(() => _orderNotifications = val);
                  },
                ),
                Divider(height: 1, indent: 16, color: borderColor),
                SwitchListTile.adaptive(
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 2,
                  ),
                  title: Text(
                    'Discounts & Deals',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: titleColor,
                    ),
                  ),
                  subtitle: Text(
                    'Promotions and flash sales',
                    style: TextStyle(fontSize: 12, color: subColor),
                  ),
                  value: _promoNotifications,
                  activeTrackColor: AppTheme.primaryBlue,
                  onChanged: (val) {
                    HapticFeedback.selectionClick();
                    setState(() => _promoNotifications = val);
                  },
                ),
              ],
            ),
            const SizedBox(height: 22),

            // Storage and cache
            _buildSectionTitle('Storage & Cache', titleColor),
            const SizedBox(height: 8),
            _buildCardGroup(
              cardBg: cardBg,
              borderColor: borderColor,
              children: [
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 4,
                  ),
                  leading: Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      color: AppTheme.dangerSoft(isDark),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    alignment: Alignment.center,
                    child: const Icon(
                      Icons.cleaning_services_rounded,
                      color: AppTheme.dangerRed,
                      size: 19,
                    ),
                  ),
                  title: Text(
                    'Clear Image Cache',
                    style: TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w700,
                      color: titleColor,
                    ),
                  ),
                  subtitle: Text(
                    'Free up cached product photos in memory',
                    style: TextStyle(fontSize: 12, color: subColor),
                  ),
                  trailing: TextButton(
                    onPressed: () {
                      HapticFeedback.lightImpact();
                      PaintingBinding.instance.imageCache.clear();
                      PaintingBinding.instance.imageCache.clearLiveImages();
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Image cache cleared.'),
                          behavior: SnackBarBehavior.floating,
                        ),
                      );
                    },
                    child: const Text(
                      'Clear',
                      style: TextStyle(
                        color: Color(0xFFEF4444),
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              ],
            ),
            if (!kReleaseMode) ...[
              const SizedBox(height: 22),

              // Backend & Network configuration (hidden in production release builds)
              _buildSectionTitle('Backend & Network', titleColor),
              const SizedBox(height: 8),
              _buildCardGroup(
                cardBg: cardBg,
                borderColor: borderColor,
                children: [
                  ListTile(
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 4,
                    ),
                    leading: Container(
                      width: 38,
                      height: 38,
                      decoration: BoxDecoration(
                        color: AppTheme.successSoft(isDark),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      alignment: Alignment.center,
                      child: const Icon(
                        Icons.cloud_done_rounded,
                        color: AppTheme.successGreen,
                        size: 19,
                      ),
                    ),
                    title: Text(
                      'FastAPI REST Backend',
                      style: TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w600,
                        color: titleColor,
                      ),
                    ),
                    subtitle: Text(
                      ApiEndpoints.baseUrl,
                      style: TextStyle(fontSize: 12, color: subColor),
                    ),
                    trailing: TextButton(
                      onPressed: _testBackendConnection,
                      child: const Text(
                        'Test',
                        style: TextStyle(
                          color: AppTheme.primaryBlue,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }

  Future<void> _testBackendConnection() async {
    try {
      final res = await ApiClient.instance.get<Map<String, dynamic>>(
        '/health',
        timeout: const Duration(seconds: 4),
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Backend healthy: ${res.data ?? "connected"}'),
          backgroundColor: const Color(0xFF10B981),
          behavior: SnackBarBehavior.floating,
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Connection check failed: $e'),
          backgroundColor: const Color(0xFFEF4444),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  Widget _buildSectionTitle(String title, Color color) {
    return Text(
      title,
      style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: color),
    );
  }

  Widget _buildCardGroup({
    required Color cardBg,
    required Color borderColor,
    required List<Widget> children,
  }) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      decoration: AppTheme.cardDecoration(
        isDark,
        radius: 16,
        color: cardBg,
        borderColor: borderColor,
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(16),
        clipBehavior: Clip.antiAlias,
        child: Column(children: children),
      ),
    );
  }
}
