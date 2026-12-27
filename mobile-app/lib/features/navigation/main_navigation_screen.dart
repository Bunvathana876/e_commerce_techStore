import 'dart:async';
import 'package:e_commerc_mobile_app/features/home/screens/home_screen.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/environment.dart';
import '../../shared/widgets/app_bottom_nav_bar.dart';
import '../auth/providers/auth_provider.dart';
import '../cart/providers/cart_provider.dart';
import '../cart/screens/cart_screen.dart';
import '../categories/screens/categories_screen.dart';
import '../favorites/screens/favorites_screen.dart';
import '../notifications/providers/notification_provider.dart';
import '../products/providers/product_provider.dart';
import '../profile/screens/profile_screen.dart';

// Main app shell with bottom navigation bar
class MainNavigationScreen extends StatefulWidget {
  const MainNavigationScreen({super.key});

  @override
  State<MainNavigationScreen> createState() => _MainNavigationScreenState();
}

class _MainNavigationScreenState extends State<MainNavigationScreen> {
  int _currentIndex = 0;

  @override
  void initState() {
    super.initState();
    if (!isFlutterTest) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        _bootstrapOnlineState();
      });
    }
  }

  void _bootstrapOnlineState() {
    final cartProvider = context.read<CartProvider>();
    unawaited(cartProvider.loadPublicShippingSettings());
    unawaited(cartProvider.loadAvailableCoupons());

    final authProvider = context.read<AuthProvider>();
    if (authProvider.isAuthenticated) {
      unawaited(authProvider.refreshUserProfile());
      unawaited(cartProvider.loadRemoteCart());
      unawaited(context.read<ProductProvider>().loadRemoteFavorites());
      try {
        unawaited(
          context.read<NotificationProvider>().loadNotifications(silent: true),
        );
      } catch (_) {
        // NotificationProvider may not be mounted in minimal shells
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    // Badge counts for cart and favorites
    final cartCount = context.watch<CartProvider>().totalItemsCount;
    final favCount = context.watch<ProductProvider>().totalFavoritesCount;

    final isDark = Theme.of(context).brightness == Brightness.dark;

    // Navigation destinations
    final screens = [
      HomeScreen(
        onSeeAllCategories: () => setState(() => _currentIndex = 1),
        onProfileTap: () => setState(() => _currentIndex = 4),
      ),
      CategoriesScreen(
        onCategorySelected: (catId) {
          context.read<ProductProvider>().selectCategory(catId);
          setState(() => _currentIndex = 0);
        },
      ),
      FavoritesScreen(onExplore: () => setState(() => _currentIndex = 0)),
      CartScreen(onExplore: () => setState(() => _currentIndex = 0)),
      const ProfileScreen(),
    ];

    final navItems = [
      const AppNavItem(
        label: 'Home',
        activeIcon: Icons.home_rounded,
        inactiveIcon: Icons.home_outlined,
      ),
      const AppNavItem(
        label: 'Categories',
        activeIcon: Icons.grid_view_rounded,
        inactiveIcon: Icons.grid_view_outlined,
      ),
      AppNavItem(
        label: 'Favorites',
        activeIcon: Icons.favorite_rounded,
        inactiveIcon: Icons.favorite_outline_rounded,
        badgeCount: favCount,
      ),
      AppNavItem(
        label: 'Cart',
        activeIcon: Icons.shopping_bag_rounded,
        inactiveIcon: Icons.shopping_bag_outlined,
        badgeCount: cartCount,
      ),
      const AppNavItem(
        label: 'Profile',
        activeIcon: Icons.person_rounded,
        inactiveIcon: Icons.person_outline_rounded,
      ),
    ];

    return Scaffold(
      extendBody: false,
      backgroundColor: AppTheme.scaffoldBg(isDark),
      body: IndexedStack(index: _currentIndex, children: screens),
      bottomNavigationBar: AppBottomNavBar(
        currentIndex: _currentIndex,
        onTap: (index) => setState(() => _currentIndex = index),
        items: navItems,
      ),
    );
  }
}
