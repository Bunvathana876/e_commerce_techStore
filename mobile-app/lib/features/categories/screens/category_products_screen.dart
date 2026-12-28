import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../../../core/theme/app_motion.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/utils/page_transitions.dart';
import '../../../shared/widgets/app_search_bar.dart';
import '../../../shared/widgets/bouncing_button.dart';
import '../../cart/providers/cart_provider.dart';
import '../../cart/screens/cart_screen.dart';
import '../../products/models/product_model.dart';
import '../../products/providers/product_provider.dart';
import '../../products/screens/product_detail_screen.dart';
import '../../products/widgets/product_grid.dart';
import '../models/category_model.dart';

// Category products listing screen
class CategoryProductsScreen extends StatefulWidget {
  final CategoryModel category;

  const CategoryProductsScreen({super.key, required this.category});

  @override
  State<CategoryProductsScreen> createState() => _CategoryProductsScreenState();
}

class _CategoryProductsScreenState extends State<CategoryProductsScreen> {
  String _searchQuery = '';
  final TextEditingController _searchController = TextEditingController();
  int _displayedCount = 6;
  bool _isLoadingMore = false;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  // Load more products when user reaches bottom
  void _onScroll(ScrollNotification scrollInfo, int totalLength) {
    if (scrollInfo.metrics.axis == Axis.vertical &&
        scrollInfo.metrics.pixels >= scrollInfo.metrics.maxScrollExtent - 250) {
      if (!_isLoadingMore && _displayedCount < totalLength) {
        setState(() => _isLoadingMore = true);
        Future.delayed(const Duration(milliseconds: 500), () {
          if (mounted) {
            setState(() {
              _displayedCount = (_displayedCount + 6).clamp(0, totalLength);
              _isLoadingMore = false;
            });
          }
        });
      }
    }
  }

  static IconData _departmentIcon(String name, int id) {
    if (id == 0) return Icons.grid_view_rounded;
    final lower = name.toLowerCase();
    if (lower.contains('shoe') ||
        lower.contains('sneaker') ||
        lower.contains('footwear')) {
      return Icons.snowshoeing_rounded;
    }
    if (lower.contains('electr') ||
        lower.contains('tech') ||
        lower.contains('gadget') ||
        lower.contains('laptop')) {
      return Icons.devices_rounded;
    }
    if (lower.contains('fashion') ||
        lower.contains('cloth') ||
        lower.contains('apparel')) {
      return Icons.checkroom_rounded;
    }
    if (lower.contains('watch')) return Icons.watch_rounded;
    if (lower.contains('audio') ||
        lower.contains('sound') ||
        lower.contains('headphone')) {
      return Icons.headphones_rounded;
    }
    if (lower.contains('bag') || lower.contains('backpack')) {
      return Icons.backpack_rounded;
    }
    if (lower.contains('game') || lower.contains('gaming')) {
      return Icons.sports_esports_rounded;
    }
    if (lower.contains('beauty') || lower.contains('skincare')) {
      return Icons.spa_rounded;
    }
    return Icons.category_outlined;
  }

  @override
  Widget build(BuildContext context) {
    final productProvider = context.watch<ProductProvider>();
    final cartProvider = context.watch<CartProvider>();
    final isDark = Theme.of(context).brightness == Brightness.dark;

    // 1. Filter products specifically for this category
    final List<ProductModel> categoryProducts = productProvider.allProducts
        .where((product) {
          final matchesCategory =
              widget.category.id == 0 ||
              product.categoryId == widget.category.id;
          final matchesSearch =
              _searchQuery.isEmpty ||
              product.name.toLowerCase().contains(_searchQuery.toLowerCase());
          return matchesCategory && matchesSearch;
        })
        .toList();

    // 2. Below-the-fold paginated slice
    final List<ProductModel> displayedProducts =
        categoryProducts.length <= _displayedCount
        ? categoryProducts
        : categoryProducts.sublist(0, _displayedCount);

    return Scaffold(
      backgroundColor: AppTheme.scaffoldBg(isDark),
      body: SafeArea(
        child: NotificationListener<ScrollNotification>(
          onNotification: (scrollInfo) {
            _onScroll(scrollInfo, categoryProducts.length);
            return false;
          },
          child: CustomScrollView(
            physics: const AlwaysScrollableScrollPhysics(
              parent: BouncingScrollPhysics(),
            ),
            slivers: [
              // App bar with back button, crisp department badge, and cart
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                  child: Row(
                    children: [
                      // Back Button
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
                            color: AppTheme.textPrimary(isDark),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),

                      // Clean vector department icon badge
                      Container(
                        width: 38,
                        height: 38,
                        decoration: BoxDecoration(
                          color: AppTheme.brandSoft(isDark),
                          borderRadius: BorderRadius.circular(11),
                          border: Border.all(
                            color: AppTheme.primaryBlue.withValues(alpha: 0.2),
                          ),
                        ),
                        alignment: Alignment.center,
                        child: Icon(
                          _departmentIcon(
                            widget.category.name,
                            widget.category.id,
                          ),
                          size: 18,
                          color: AppTheme.primaryBlue,
                        ),
                      ),
                      const SizedBox(width: 10),

                      // Title & live item count
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              widget.category.name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 19,
                                fontWeight: FontWeight.w800,
                                color: AppTheme.textPrimary(isDark),
                                letterSpacing: -0.4,
                              ),
                            ),
                            AnimatedValueText(
                              '${categoryProducts.length} items available',
                              style: TextStyle(
                                fontSize: 12,
                                fontFeatures: AppTheme.tabularFigures,
                                color: AppTheme.textMuted(isDark),
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      ),

                      // Cart Button with animated badge
                      BouncingButton(
                        onTap: () {
                          Navigator.of(
                            context,
                          ).push(SmoothPageRoute(page: const CartScreen()));
                        },
                        child: Stack(
                          clipBehavior: Clip.none,
                          children: [
                            Container(
                              width: 44,
                              height: 44,
                              decoration: AppTheme.iconCircleDecoration(isDark),
                              alignment: Alignment.center,
                              child: Icon(
                                Icons.shopping_bag_outlined,
                                size: 19,
                                color: AppTheme.textPrimary(isDark),
                              ),
                            ),
                            Positioned(
                              top: -2,
                              right: -2,
                              child: AnimatedSwitcher(
                                duration: AppMotion.duration(
                                  context,
                                  AppMotion.micro,
                                ),
                                switchInCurve: AppMotion.easeOut,
                                switchOutCurve: AppMotion.easeOut,
                                transitionBuilder: (child, anim) =>
                                    FadeTransition(
                                      opacity: anim,
                                      child: ScaleTransition(
                                        scale: Tween<double>(
                                          begin: 0.8,
                                          end: 1.0,
                                        ).animate(anim),
                                        child: child,
                                      ),
                                    ),
                                child: cartProvider.totalItemsCount > 0
                                    ? Container(
                                        key: ValueKey<int>(
                                          cartProvider.totalItemsCount,
                                        ),
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 5,
                                          vertical: 2,
                                        ),
                                        decoration: const BoxDecoration(
                                          color: AppTheme.dangerRed,
                                          shape: BoxShape.circle,
                                        ),
                                        constraints: const BoxConstraints(
                                          minWidth: 18,
                                          minHeight: 18,
                                        ),
                                        alignment: Alignment.center,
                                        child: Text(
                                          '${cartProvider.totalItemsCount}',
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontSize: 9.5,
                                            fontWeight: FontWeight.w800,
                                            fontFeatures:
                                                AppTheme.tabularFigures,
                                          ),
                                          textAlign: TextAlign.center,
                                        ),
                                      )
                                    : const SizedBox.shrink(
                                        key: ValueKey('empty-cart-badge'),
                                      ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),

              // Unified pill search bar with animated focus ring
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 10, 20, 14),
                  child: AppSearchBar(
                    controller: _searchController,
                    hintText: 'Search in ${widget.category.name}...',
                    borderRadius: BorderRadius.circular(24),
                    onChanged: (val) => setState(() {
                      _searchQuery = val.trim();
                      _displayedCount = 6;
                    }),
                    onClear: () {
                      HapticFeedback.selectionClick();
                      _searchController.clear();
                      setState(() {
                        _searchQuery = '';
                        _displayedCount = 6;
                      });
                    },
                  ),
                ),
              ),

              // 2-column product grid or empty state
              if (categoryProducts.isEmpty)
                SliverFillRemaining(
                  hasScrollBody: false,
                  child: Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          padding: const EdgeInsets.all(20),
                          decoration: BoxDecoration(
                            color: const Color(
                              0xFF2563EB,
                            ).withValues(alpha: isDark ? 0.2 : 0.08),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(
                            Icons.inventory_2_outlined,
                            size: 56,
                            color: Color(0xFF2563EB),
                          ),
                        ),
                        const SizedBox(height: 16),
                        Text(
                          _searchQuery.isNotEmpty
                              ? 'No results for "$_searchQuery"'
                              : 'No products in this department yet',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                            color: isDark
                                ? Colors.white
                                : const Color(0xFF0F172A),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Check back later for new arrivals',
                          style: TextStyle(
                            fontSize: 13,
                            color: isDark
                                ? Colors.grey.shade400
                                : Colors.grey.shade600,
                          ),
                        ),
                      ],
                    ),
                  ),
                )
              else
                SliverProductGrid(
                  padding: const EdgeInsets.fromLTRB(20, 6, 20, 28),
                  products: displayedProducts,
                  heroTagPrefix: 'cat-product',
                  onTap: (item) {
                    Navigator.of(context).push(
                      SmoothPageRoute(page: ProductDetailScreen(product: item)),
                    );
                  },
                  onToggleFavorite: (id) => productProvider.toggleFavorite(id),
                  onAddToCart: (item) {
                    cartProvider.addItem(item, quantity: 1);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('Added ${item.name} to cart!'),
                        duration: const Duration(seconds: 1),
                        behavior: SnackBarBehavior.floating,
                      ),
                    );
                  },
                ),

              // Loading spinner for next page
              if (_isLoadingMore)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 24),
                    child: Center(
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2.2,
                              color: Color(0xFF2563EB),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Text(
                            'Loading more items...',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: isDark
                                  ? Colors.grey.shade400
                                  : Colors.grey.shade600,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                )
              else if (displayedProducts.length == categoryProducts.length &&
                  categoryProducts.length >= 6)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
                    child: Center(
                      child: Text(
                        "You've viewed all ${categoryProducts.length} products ✓",
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w500,
                          color: isDark
                              ? Colors.grey.shade500
                              : Colors.grey.shade400,
                        ),
                      ),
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
