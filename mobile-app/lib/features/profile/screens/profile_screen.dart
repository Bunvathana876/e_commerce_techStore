import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../../../app/routes.dart';
import '../../../core/theme/app_motion.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/utils/page_transitions.dart';
import '../../../shared/widgets/bouncing_button.dart';
import '../../auth/providers/auth_provider.dart';
import '../../cart/providers/cart_provider.dart';
import '../../checkout/models/address_model.dart';
import '../../checkout/services/address_service.dart';
import '../../orders/providers/order_provider.dart';
import '../../orders/screens/order_history_screen.dart';
import '../../notifications/providers/notification_provider.dart';
import '../../notifications/screens/notifications_screen.dart';
import '../../products/providers/product_provider.dart';
import '../settings/screens/settings_screen.dart';

// Profile screen displaying account information, stats, settings, and logout.
class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  bool _notificationsEnabled = true;

  @override
  Widget build(BuildContext context) {
    final authProvider = context.watch<AuthProvider>();
    final productProvider = context.watch<ProductProvider>();
    final cartProvider = context.watch<CartProvider>();
    OrderProvider? orderProvider;
    try {
      orderProvider = context.watch<OrderProvider>();
    } catch (_) {
      // In isolated widget tests where OrderProvider might not be injected
    }
    final activeOrdersCount = orderProvider?.activeOrdersCount ?? 0;
    int unreadNotifs = 0;
    try {
      unreadNotifs = context.watch<NotificationProvider>().unreadCount;
    } catch (_) {
      // In isolated widget tests where NotificationProvider might not be injected
    }
    final user = authProvider.currentUser;

    final displayName = user?.fullName.isNotEmpty == true
        ? user!.fullName
        : 'Blue Panda Customer';
    final displayEmail = user?.email.isNotEmpty == true
        ? user!.email
        : 'Not signed in';
    final roleName = (user?.role ?? 'customer').toUpperCase();

    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: Colors.transparent,
      appBar: AppBar(
        title: const Text(
          'My Profile',
          style: TextStyle(fontWeight: FontWeight.w800, fontSize: 20),
        ),
        centerTitle: false,
        actions: [
          IconButton(
            tooltip: 'Settings',
            icon: Icon(
              Icons.settings_outlined,
              color: isDark ? Colors.white : const Color(0xFF1E293B),
            ),
            onPressed: () {
              Navigator.of(
                context,
              ).push(SmoothPageRoute(page: const SettingsScreen()));
            },
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 36),
        children: [
          // User profile card
          Container(
            padding: const EdgeInsets.all(20),
            decoration: AppTheme.cardDecoration(isDark, radius: 18),
            child: Row(
              children: [
                // Crisp Brand Avatar
                Container(
                  width: 60,
                  height: 60,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: AppTheme.primaryBlue,
                    border: Border.all(
                      color: AppTheme.primaryBlue.withValues(alpha: 0.25),
                      width: 2,
                    ),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    displayName.isNotEmpty
                        ? displayName.substring(0, 1).toUpperCase()
                        : 'U',
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                    ),
                  ),
                ),
                const SizedBox(width: 16),

                // Name, Email & Role Tag
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Flexible(
                            child: Text(
                              displayName,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 17,
                                fontWeight: FontWeight.w700,
                                letterSpacing: -0.2,
                                color: AppTheme.textPrimary(isDark),
                              ),
                            ),
                          ),
                          const SizedBox(width: 6),
                          const Icon(
                            Icons.verified_rounded,
                            size: 16,
                            color: AppTheme.primaryBlue,
                          ),
                        ],
                      ),
                      const SizedBox(height: 2),
                      Text(
                        displayEmail,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 13,
                          color: AppTheme.textMuted(isDark),
                        ),
                      ),
                      const SizedBox(height: 8),

                      // Clean Role Tag
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 3,
                        ),
                        decoration: BoxDecoration(
                          color: AppTheme.brandSoft(isDark),
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(
                            color: AppTheme.primaryBlue.withValues(
                              alpha: isDark ? 0.35 : 0.20,
                            ),
                            width: 0.8,
                          ),
                        ),
                        child: Text(
                          '$roleName MEMBER',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            color: isDark
                                ? const Color(0xFF93C5FD)
                                : AppTheme.primaryBlue,
                            letterSpacing: 0.3,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Quick account summary cards
          Row(
            children: [
              _buildStatCard(
                title: 'Orders',
                value: '$activeOrdersCount Active',
                icon: Icons.local_shipping_outlined,
                color: const Color(0xFF2563EB),
                isDark: isDark,
                onTap: () {
                  Navigator.of(
                    context,
                  ).push(SmoothPageRoute(page: const OrderHistoryScreen()));
                },
              ),
              const SizedBox(width: 10),
              _buildStatCard(
                title: 'Wishlist',
                value: '${productProvider.totalFavoritesCount} Saved',
                icon: Icons.favorite_border_rounded,
                color: const Color(0xFFEF4444),
                isDark: isDark,
              ),
              const SizedBox(width: 10),
              _buildStatCard(
                title: 'Cart',
                value: '${cartProvider.totalItemsCount} Items',
                icon: Icons.shopping_bag_outlined,
                color: const Color(0xFF10B981),
                isDark: isDark,
              ),
            ],
          ),
          const SizedBox(height: 22),

          // Orders and shopping navigation
          _buildSectionHeader('Orders & Shopping', isDark),
          const SizedBox(height: 8),
          _buildCardGroup([
            _buildProfileTile(
              icon: Icons.receipt_long_outlined,
              iconColor: const Color(0xFF2563EB),
              title: 'My Orders',
              subtitle: 'Track active deliveries & view history',
              isDark: isDark,
              badge: activeOrdersCount > 0
                  ? Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 2,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFF2563EB),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        '$activeOrdersCount Active',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    )
                  : null,
              onTap: () {
                Navigator.of(
                  context,
                ).push(SmoothPageRoute(page: const OrderHistoryScreen()));
              },
            ),
            Divider(
              height: 1,
              indent: 56,
              color: isDark ? const Color(0xFF334155) : const Color(0xFFF1F5F9),
            ),
            _buildProfileTile(
              icon: Icons.location_on_outlined,
              iconColor: const Color(0xFFF59E0B),
              title: 'Shipping Addresses',
              subtitle: 'Manage saved delivery addresses',
              isDark: isDark,
              onTap: () => _showShippingAddressesSheet(context, isDark),
            ),
            Divider(
              height: 1,
              indent: 56,
              color: isDark ? const Color(0xFF334155) : const Color(0xFFF1F5F9),
            ),
            _buildProfileTile(
              icon: Icons.credit_card_outlined,
              iconColor: const Color(0xFF10B981),
              title: 'Payment Methods',
              subtitle: 'Credit / Debit Card, Cash on Delivery',
              isDark: isDark,
              onTap: () => _showPaymentMethodsSheet(context, isDark),
            ),
          ], isDark),
          const SizedBox(height: 22),

          // Preferences and security navigation
          _buildSectionHeader('Preferences & Security', isDark),
          const SizedBox(height: 8),
          _buildCardGroup([
            _buildProfileTile(
              icon: Icons.notifications_outlined,
              iconColor: const Color(0xFF8B5CF6),
              title: 'Notifications',
              subtitle: 'Order updates, offers & alerts',
              isDark: isDark,
              badge: unreadNotifs > 0
                  ? Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 2,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEF4444),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        '$unreadNotifs New',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    )
                  : null,
              onTap: () {
                Navigator.of(
                  context,
                ).push(SmoothPageRoute(page: const NotificationsScreen()));
              },
            ),
            Divider(
              height: 1,
              indent: 56,
              color: isDark ? const Color(0xFF334155) : const Color(0xFFF1F5F9),
            ),
            _buildProfileTile(
              icon: Icons.settings_outlined,
              iconColor: const Color(0xFF2563EB),
              title: 'App Settings',
              subtitle: 'Dark mode, currency, language & cache',
              isDark: isDark,
              onTap: () {
                Navigator.of(
                  context,
                ).push(SmoothPageRoute(page: const SettingsScreen()));
              },
            ),
            Divider(
              height: 1,
              indent: 56,
              color: isDark ? const Color(0xFF334155) : const Color(0xFFF1F5F9),
            ),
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
                  Icons.notifications_none_rounded,
                  color: AppTheme.textSecondary(isDark),
                  size: 19,
                ),
              ),
              title: Text(
                'Push Notifications',
                style: TextStyle(
                  fontSize: 14.5,
                  fontWeight: FontWeight.w700,
                  color: isDark ? Colors.white : const Color(0xFF0F172A),
                ),
              ),
              subtitle: Text(
                'Receive instant status updates on orders',
                style: TextStyle(
                  fontSize: 12,
                  color: isDark ? Colors.grey.shade400 : Colors.grey.shade500,
                ),
              ),
              trailing: Switch.adaptive(
                value: _notificationsEnabled,
                activeTrackColor: AppTheme.primaryBlue,
                onChanged: (val) {
                  HapticFeedback.selectionClick();
                  setState(() => _notificationsEnabled = val);
                },
              ),
            ),
            Divider(
              height: 1,
              indent: 56,
              color: isDark ? const Color(0xFF334155) : const Color(0xFFF1F5F9),
            ),
            _buildProfileTile(
              icon: Icons.shield_outlined,
              iconColor: const Color(0xFF0284C7),
              title: 'Account Security',
              subtitle: 'Password & active sessions',
              isDark: isDark,
              onTap: () => _showAccountSecuritySheet(context, isDark),
            ),
            Divider(
              height: 1,
              indent: 56,
              color: isDark ? const Color(0xFF334155) : const Color(0xFFF1F5F9),
            ),
            _buildProfileTile(
              icon: Icons.help_outline_rounded,
              iconColor: const Color(0xFF64748B),
              title: 'Help Center & Support',
              subtitle: 'FAQ, contact support & chat',
              isDark: isDark,
              onTap: () => _showHelpCenterSheet(context, isDark),
            ),
          ], isDark),
          const SizedBox(height: 24),

          // Logout button
          BouncingButton(
            onTap: () => _showLogoutDialog(context, authProvider),
            child: Container(
              height: 50,
              decoration: BoxDecoration(
                color: AppTheme.dangerSoft(isDark),
                borderRadius: BorderRadius.circular(AppTheme.radiusMd),
                border: Border.all(
                  color: AppTheme.dangerRed.withValues(
                    alpha: isDark ? 0.32 : 0.22,
                  ),
                  width: 1.0,
                ),
              ),
              alignment: Alignment.center,
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.logout_rounded,
                    size: 19,
                    color: AppTheme.dangerRed,
                  ),
                  SizedBox(width: 8),
                  Text(
                    'Log Out',
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                      color: AppTheme.dangerRed,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),

          // App version footer
          Center(
            child: Text(
              'Blue Panda E-Commerce • v1.0.0 (Build 2026)',
              style: TextStyle(
                fontSize: 11.5,
                color: isDark ? Colors.grey.shade500 : Colors.grey.shade400,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }

  // Helper widgets

  Widget _buildSectionHeader(String title, bool isDark) {
    return Text(
      title,
      style: TextStyle(
        fontSize: 15,
        fontWeight: FontWeight.w800,
        color: isDark ? Colors.white : const Color(0xFF0F172A),
      ),
    );
  }

  Widget _buildCardGroup(List<Widget> children, bool isDark) {
    return Container(
      decoration: AppTheme.cardDecoration(isDark, radius: 16),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(16),
        clipBehavior: Clip.antiAlias,
        child: Column(children: children),
      ),
    );
  }

  Widget _buildProfileTile({
    required IconData icon,
    required Color iconColor,
    required String title,
    required String subtitle,
    Widget? badge,
    required VoidCallback onTap,
    required bool isDark,
  }) {
    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      leading: Container(
        width: 38,
        height: 38,
        decoration: BoxDecoration(
          color: AppTheme.surfaceSubtle(isDark),
          borderRadius: BorderRadius.circular(10),
        ),
        alignment: Alignment.center,
        child: Icon(icon, color: AppTheme.textSecondary(isDark), size: 19),
      ),
      title: Text(
        title,
        style: TextStyle(
          fontSize: 14.5,
          fontWeight: FontWeight.w600,
          color: AppTheme.textPrimary(isDark),
        ),
      ),
      subtitle: Text(
        subtitle,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: TextStyle(
          fontSize: 12,
          color: AppTheme.textMuted(isDark),
        ),
      ),
      trailing: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (badge != null) ...[badge, const SizedBox(width: 8)],
          Icon(
            Icons.arrow_forward_ios_rounded,
            size: 13,
            color: AppTheme.textMuted(isDark),
          ),
        ],
      ),
      onTap: onTap,
    );
  }

  Widget _buildStatCard({
    required String title,
    required String value,
    required IconData icon,
    required Color color,
    required bool isDark,
    VoidCallback? onTap,
  }) {
    return Expanded(
      child: BouncingButton(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
          decoration: AppTheme.cardDecoration(isDark, radius: 16),
          child: Column(
            children: [
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: AppTheme.surfaceSubtle(isDark),
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: Icon(icon, size: 16, color: color),
              ),
              const SizedBox(height: 8),
              FittedBox(
                fit: BoxFit.scaleDown,
                child: AnimatedValueText(
                  value,
                  maxLines: 1,
                  style: TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    fontFeatures: AppTheme.tabularFigures,
                    color: AppTheme.textPrimary(isDark),
                  ),
                ),
              ),
              const SizedBox(height: 2),
              FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(
                  title,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w500,
                    color: AppTheme.textMuted(isDark),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // Bottom sheets

  void _showShippingAddressesSheet(BuildContext context, bool isDark) {
    final authProvider = context.read<AuthProvider>();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.cardBg(isDark),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => _SavedAddressesSheet(
        isDark: isDark,
        userId: authProvider.currentUser?.id,
        isAuthenticated: authProvider.isAuthenticated,
      ),
    );
  }

  void _showPaymentMethodsSheet(BuildContext context, bool isDark) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.cardBg(isDark),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: isDark
                        ? const Color(0xFF334155)
                        : const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: const Color(0xFF10B981).withValues(alpha: 0.15),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.credit_card_rounded,
                      color: Color(0xFF10B981),
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Text(
                    'Supported Payment Methods',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                      color: isDark ? Colors.white : const Color(0xFF0F172A),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              _buildPaymentMethodTile(
                icon: Icons.credit_card_outlined,
                title: 'Credit / Debit Card',
                subtitle: 'Visa, Mastercard & verified Stripe card checkout',
                status: 'Supported',
                isDark: isDark,
              ),
              const SizedBox(height: 10),
              _buildPaymentMethodTile(
                icon: Icons.local_atm_outlined,
                title: 'Cash on Delivery (COD)',
                subtitle: 'Pay cash upon receiving your delivery',
                status: 'Available',
                isDark: isDark,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPaymentMethodTile({
    required IconData icon,
    required String title,
    required String subtitle,
    required String status,
    required bool isDark,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0F172A) : const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isDark ? const Color(0xFF253248) : const Color(0xFFE2E8F0),
        ),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: const Color(
                0xFF2563EB,
              ).withValues(alpha: isDark ? 0.2 : 0.1),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, size: 20, color: const Color(0xFF2563EB)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: isDark ? Colors.white : const Color(0xFF0F172A),
                  ),
                ),
                Text(
                  subtitle,
                  style: TextStyle(
                    fontSize: 11,
                    color: isDark
                        ? Colors.grey.shade400
                        : const Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
            decoration: BoxDecoration(
              color: (status == 'Demo'
                      ? const Color(0xFFD97706)
                      : const Color(0xFF10B981))
                  .withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(6),
            ),
            child: Text(
              status,
              style: TextStyle(
                fontSize: 10.5,
                fontWeight: FontWeight.w800,
                color: status == 'Demo'
                    ? const Color(0xFFD97706)
                    : const Color(0xFF10B981),
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _showAccountSecuritySheet(BuildContext context, bool isDark) {
    final authProvider = context.read<AuthProvider>();
    showModalBottomSheet(
      context: context,
      backgroundColor: AppTheme.cardBg(isDark),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 20, 24, 28),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: AppTheme.border(isDark),
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 18),
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: AppTheme.brandSoft(isDark),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.shield_outlined,
                      color: AppTheme.primaryBlue,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Text(
                    'Account Security',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      color: AppTheme.textPrimary(isDark),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(
                  Icons.lock_reset_rounded,
                  color: AppTheme.primaryBlue,
                ),
                title: Text(
                  'Change Password',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    color: AppTheme.textPrimary(isDark),
                  ),
                ),
                subtitle: Text(
                  'Update your current account password',
                  style: TextStyle(
                    fontSize: 12,
                    color: AppTheme.textMuted(isDark),
                  ),
                ),
                trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 14),
                onTap: () {
                  Navigator.pop(ctx);
                  _showChangePasswordDialog(context, authProvider);
                },
              ),
              const Divider(),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(
                  Icons.devices_outlined,
                  color: AppTheme.dangerRed,
                ),
                title: Text(
                  'Sign Out All Devices',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    color: AppTheme.textPrimary(isDark),
                  ),
                ),
                subtitle: Text(
                  'Revoke active sessions on every device',
                  style: TextStyle(
                    fontSize: 12,
                    color: AppTheme.textMuted(isDark),
                  ),
                ),
                trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 14),
                onTap: () async {
                  Navigator.pop(ctx);
                  await authProvider.logoutAllDevices();
                  if (!context.mounted) return;
                  Navigator.pushNamedAndRemoveUntil(
                    context,
                    AppRoutes.welcome,
                    (route) => false,
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showChangePasswordDialog(
    BuildContext context,
    AuthProvider authProvider,
  ) {
    final currentCtrl = TextEditingController();
    final newCtrl = TextEditingController();
    final confirmCtrl = TextEditingController();
    final formKey = GlobalKey<FormState>();

    showDialog<void>(
      context: context,
      builder: (dialogCtx) {
        var submitting = false;
        return StatefulBuilder(
          builder: (ctx, setDialogState) => AlertDialog(
            title: const Text('Change Password'),
            content: Form(
              key: formKey,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    TextFormField(
                      controller: currentCtrl,
                      obscureText: true,
                      decoration: const InputDecoration(
                        labelText: 'Current password',
                      ),
                      validator: (v) => (v == null || v.isEmpty)
                          ? 'Enter your current password'
                          : null,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: newCtrl,
                      obscureText: true,
                      decoration: const InputDecoration(
                        labelText: 'New password',
                      ),
                      validator: (v) => (v == null || v.length < 8)
                          ? 'Use at least 8 characters'
                          : null,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: confirmCtrl,
                      obscureText: true,
                      decoration: const InputDecoration(
                        labelText: 'Confirm new password',
                      ),
                      validator: (v) =>
                          v != newCtrl.text ? 'Passwords do not match' : null,
                    ),
                  ],
                ),
              ),
            ),
            actions: [
              TextButton(
                onPressed: submitting ? null : () => Navigator.pop(dialogCtx),
                child: const Text('Cancel'),
              ),
              FilledButton(
                onPressed: submitting
                    ? null
                    : () async {
                        if (!(formKey.currentState?.validate() ?? false)) {
                          return;
                        }
                        setDialogState(() => submitting = true);
                        final ok = await authProvider.changePassword(
                          currentPassword: currentCtrl.text,
                          newPassword: newCtrl.text,
                        );
                        if (!dialogCtx.mounted) return;
                        if (ok) {
                          Navigator.pop(dialogCtx);
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Password updated successfully.'),
                                behavior: SnackBarBehavior.floating,
                              ),
                            );
                          }
                        } else {
                          setDialogState(() => submitting = false);
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(
                                  authProvider.errorMessage ??
                                      'Unable to update password.',
                                ),
                                backgroundColor: AppTheme.dangerRed,
                                behavior: SnackBarBehavior.floating,
                              ),
                            );
                          }
                        }
                      },
                child: submitting
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Text('Update'),
              ),
            ],
          ),
        );
      },
    ).whenComplete(() {
      currentCtrl.dispose();
      newCtrl.dispose();
      confirmCtrl.dispose();
    });
  }

  void _showHelpCenterSheet(BuildContext context, bool isDark) {
    showModalBottomSheet(
      context: context,
      backgroundColor: isDark ? const Color(0xFF1E293B) : Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(24, 20, 24, 32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: isDark
                      ? const Color(0xFF334155)
                      : const Color(0xFFCBD5E1),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 18),
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: const Color(0xFF64748B).withValues(alpha: 0.15),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.help_outline_rounded,
                    color: Color(0xFF64748B),
                    size: 22,
                  ),
                ),
                const SizedBox(width: 12),
                Text(
                  'Help & Customer Support',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    color: isDark ? Colors.white : const Color(0xFF0F172A),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(
                Icons.chat_bubble_outline_rounded,
                color: Color(0xFF2563EB),
              ),
              title: Text(
                'Live Chat with Support',
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 14,
                  color: isDark ? Colors.white : const Color(0xFF0F172A),
                ),
              ),
              subtitle: Text(
                'Available 24/7 for order questions',
                style: TextStyle(
                  fontSize: 12,
                  color: isDark ? Colors.grey.shade400 : Colors.grey.shade600,
                ),
              ),
              trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 14),
              onTap: () {
                Navigator.pop(ctx);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Support agent will connect shortly.'),
                    behavior: SnackBarBehavior.floating,
                  ),
                );
              },
            ),
            const Divider(),
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(
                Icons.mail_outline_rounded,
                color: Color(0xFFF59E0B),
              ),
              title: Text(
                'Email Support',
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 14,
                  color: isDark ? Colors.white : const Color(0xFF0F172A),
                ),
              ),
              subtitle: Text(
                'support@bluepanda.com',
                style: TextStyle(
                  fontSize: 12,
                  color: isDark ? Colors.grey.shade400 : Colors.grey.shade600,
                ),
              ),
              trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 14),
              onTap: () {
                Navigator.pop(ctx);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Contact support at support@bluepanda.com'),
                    behavior: SnackBarBehavior.floating,
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  // Logout confirmation dialog

  void _showLogoutDialog(BuildContext context, AuthProvider authProvider) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Row(
          children: [
            Icon(Icons.logout_rounded, color: Color(0xFFDC2626)),
            SizedBox(width: 10),
            Text(
              'Log Out',
              style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18),
            ),
          ],
        ),
        content: const Text(
          'Are you sure you want to sign out of Blue Panda? You will need to log in again to view your saved addresses and orders.',
          style: TextStyle(fontSize: 14, height: 1.4),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text(
              'Cancel',
              style: TextStyle(
                fontWeight: FontWeight.w600,
                color: Color(0xFF64748B),
              ),
            ),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFDC2626),
              foregroundColor: Colors.white,
              elevation: 0,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
            onPressed: () {
              Navigator.pop(ctx);
              // Clear cached orders from OrderProvider
              try {
                Provider.of<OrderProvider>(
                  context,
                  listen: false,
                ).clearOrders();
              } catch (_) {}
              // Clear user state & token
              authProvider.logout();
              // Reset navigation back to Welcome screen
              Navigator.pushNamedAndRemoveUntil(
                context,
                AppRoutes.welcome,
                (route) => false,
              );
            },
            child: const Text(
              'Log Out',
              style: TextStyle(fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }
}

class _SavedAddressesSheet extends StatefulWidget {
  final bool isDark;
  final int? userId;
  final bool isAuthenticated;

  const _SavedAddressesSheet({
    required this.isDark,
    required this.userId,
    required this.isAuthenticated,
  });

  @override
  State<_SavedAddressesSheet> createState() => _SavedAddressesSheetState();
}

class _SavedAddressesSheetState extends State<_SavedAddressesSheet> {
  final AddressService _addressService = AddressService();
  bool _isLoading = false;
  String? _error;
  List<AddressModel> _addresses = const [];

  @override
  void initState() {
    super.initState();
    if (widget.isAuthenticated) {
      _loadAddresses();
    }
  }

  Future<void> _loadAddresses() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final resolvedUserId =
          widget.userId ?? await _addressService.currentUserId();
      final items = await _addressService.list(resolvedUserId);
      if (!mounted) return;
      setState(() {
        _addresses = items;
        _isLoading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'Unable to load saved addresses from the server.';
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = widget.isDark;
    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: AppTheme.border(isDark),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: AppTheme.brandSoft(isDark),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.location_on_outlined,
                    color: AppTheme.primaryBlue,
                    size: 20,
                  ),
                ),
                const SizedBox(width: 10),
                Text(
                  'Shipping Addresses',
                  style: TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                    color: AppTheme.textPrimary(isDark),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            if (!widget.isAuthenticated)
              Text(
                'Sign in to view and manage your saved delivery addresses.',
                style: TextStyle(
                  fontSize: 13.5,
                  color: AppTheme.textMuted(isDark),
                ),
              )
            else if (_isLoading)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 24),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (_error != null)
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _error!,
                    style: TextStyle(
                      fontSize: 13.5,
                      color: AppTheme.textMuted(isDark),
                    ),
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    onPressed: _loadAddresses,
                    icon: const Icon(Icons.refresh_rounded, size: 18),
                    label: const Text('Retry'),
                  ),
                ],
              )
            else if (_addresses.isEmpty)
              Text(
                'No saved delivery addresses yet. You can add one during checkout.',
                style: TextStyle(
                  fontSize: 13.5,
                  color: AppTheme.textMuted(isDark),
                ),
              )
            else
              ..._addresses.map(
                (addr) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(14),
                    decoration: AppTheme.cardDecoration(
                      isDark,
                      radius: 14,
                      color: AppTheme.scaffoldBg(isDark),
                      borderColor: addr.isDefault
                          ? AppTheme.primaryBlue
                          : AppTheme.border(isDark),
                      borderWidth: addr.isDefault ? 1.4 : 1.0,
                      elevated: false,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text(
                                addr.label.isNotEmpty
                                    ? addr.label
                                    : addr.recipientName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w700,
                                  color: AppTheme.textPrimary(isDark),
                                ),
                              ),
                            ),
                            if (addr.isDefault)
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 7,
                                  vertical: 2,
                                ),
                                decoration: BoxDecoration(
                                  color: AppTheme.brandSoft(isDark),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: const Text(
                                  'DEFAULT',
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w700,
                                    color: AppTheme.primaryBlue,
                                  ),
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${addr.recipientName} (${addr.phoneNumber})',
                          style: TextStyle(
                            fontSize: 12,
                            color: AppTheme.textMuted(isDark),
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          addr.fullAddress,
                          style: TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w500,
                            color: AppTheme.textSecondary(isDark),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
