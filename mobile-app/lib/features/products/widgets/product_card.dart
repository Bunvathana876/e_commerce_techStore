import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:shimmer/shimmer.dart';
import '../../../../core/theme/app_motion.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/bouncing_button.dart';
import '../models/product_model.dart';

/// Card widget displaying product image, price, rating, and actions in grid views.
///
/// Designed with a compact vertical layout, square image area, high-contrast price
/// hierarchy, neat discount badges, and graceful fallback placeholders.
class ProductCard extends StatelessWidget {
  final ProductModel product;
  final VoidCallback onTap;
  final VoidCallback onToggleFavorite;
  final VoidCallback? onAddToCart;
  final Object? heroTag;

  const ProductCard({
    super.key,
    required this.product,
    required this.onTap,
    required this.onToggleFavorite,
    this.onAddToCart,
    this.heroTag,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;

    return BouncingButton(
      onTap: onTap,
      scaleFactor: 0.98,
      child: Container(
        decoration: AppTheme.cardDecoration(isDark, radius: 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Square Thumbnail (aspectRatio: 1.0) with discount badge and favorite button
            Stack(
              children: [
                ClipRRect(
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(15),
                  ),
                  child: AspectRatio(
                    aspectRatio: 1.0,
                    child: Container(
                      decoration: BoxDecoration(
                        color: isDark
                            ? const Color(0xFF0F172A)
                            : AppTheme.lightSurfaceSubtle,
                        border: Border(
                          bottom: BorderSide(
                            color: AppTheme.border(isDark).withValues(
                              alpha: isDark ? 0.45 : 0.65,
                            ),
                            width: 0.7,
                          ),
                        ),
                      ),
                      child: Hero(
                        tag: heroTag ?? 'product-image-${product.id}',
                        child: _buildImage(context, isDark),
                      ),
                    ),
                  ),
                ),

                // Stock / Discount Badge (Top Left)
                if (product.isOutOfStock)
                  Positioned(
                    top: 8,
                    left: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 7,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: AppTheme.lightTextPrimary.withValues(alpha: 0.88),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: const Text(
                        'OUT OF STOCK',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 9,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.2,
                        ),
                      ),
                    ),
                  )
                else if (product.discountPercent > 0)
                  Positioned(
                    top: 8,
                    left: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 7,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: AppTheme.dangerRed,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        '-${product.discountPercent}%',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.2,
                        ),
                      ),
                    ),
                  ),

                if (!product.isOutOfStock && product.isLowStock)
                  Positioned(
                    bottom: 8,
                    left: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 7,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: AppTheme.warningAmber.withValues(alpha: 0.94),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        '${product.stock} left',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 9.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),

                // Favorite Heart Button (Top Right)
                Positioned(
                  top: 8,
                  right: 8,
                  child: Semantics(
                    button: true,
                    label: product.isFavorite
                        ? 'Remove from wishlist'
                        : 'Add to wishlist',
                    child: BouncingButton(
                      onTap: () {
                        HapticFeedback.lightImpact();
                        onToggleFavorite();
                      },
                      enableHaptics: false,
                      child: Container(
                        width: 32,
                        height: 32,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: isDark
                              ? const Color(0xFF0F172A).withValues(alpha: 0.86)
                              : Colors.white.withValues(alpha: 0.94),
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: AppTheme.border(isDark).withValues(
                              alpha: isDark ? 0.6 : 0.9,
                            ),
                            width: 0.8,
                          ),
                        ),
                        child: AnimatedSwitcher(
                          duration: AppMotion.duration(
                            context,
                            AppMotion.micro,
                          ),
                          switchInCurve: AppMotion.easeOut,
                          switchOutCurve: AppMotion.easeOut,
                          transitionBuilder: (child, anim) => FadeTransition(
                            opacity: anim,
                            child: ScaleTransition(
                              scale: Tween<double>(
                                begin: 0.78,
                                end: 1.0,
                              ).animate(anim),
                              child: child,
                            ),
                          ),
                          child: Icon(
                            product.isFavorite
                                ? Icons.favorite_rounded
                                : Icons.favorite_border_rounded,
                            key: ValueKey<bool>(product.isFavorite),
                            size: 16,
                            color: product.isFavorite
                                ? AppTheme.dangerRed
                                : AppTheme.textMuted(isDark),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),

            // Product details: rating, title, description, and price hierarchy
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(10, 8, 10, 9),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    // Upper block: Rating row + title + description
                    Flexible(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (product.rating > 0)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 3),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.star_rounded,
                                    size: 12.5,
                                    color: Color(0xFFF59E0B),
                                  ),
                                  const SizedBox(width: 2.5),
                                  Text(
                                    product.rating.toStringAsFixed(1),
                                    style: TextStyle(
                                      fontSize: 10.5,
                                      fontWeight: FontWeight.w700,
                                      color: AppTheme.textPrimary(isDark),
                                    ),
                                  ),
                                  if (product.reviewCount > 0) ...[
                                    const SizedBox(width: 2.5),
                                    Text(
                                      '(${product.reviewCount})',
                                      style: TextStyle(
                                        fontSize: 10,
                                        fontWeight: FontWeight.w500,
                                        color: AppTheme.textMuted(isDark),
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),

                          // Title with crisp line height
                          Text(
                            product.name,
                            maxLines: product.description.isNotEmpty ? 1 : 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              height: 1.2,
                              color: AppTheme.textPrimary(isDark),
                              letterSpacing: -0.2,
                            ),
                          ),

                          // Subtitle / Product description snippet
                          if (product.description.isNotEmpty) ...[
                            const SizedBox(height: 2),
                            Text(
                              product.description,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w400,
                                height: 1.2,
                                color: AppTheme.textMuted(isDark),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),

                    // Lower block: Clear Price Hierarchy
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.baseline,
                      textBaseline: TextBaseline.alphabetic,
                      children: [
                        Text(
                          '\$${product.price.toStringAsFixed(2)}',
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            fontFeatures: AppTheme.tabularFigures,
                            color: AppTheme.primaryBlue,
                            letterSpacing: -0.3,
                          ),
                        ),
                        if (product.originalPrice != null &&
                            product.originalPrice! > product.price) ...[
                          const SizedBox(width: 6),
                          Flexible(
                            child: Text(
                              '\$${product.originalPrice!.toStringAsFixed(2)}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 11,
                                fontFeatures: AppTheme.tabularFigures,
                                color: AppTheme.textMuted(isDark),
                                decoration: TextDecoration.lineThrough,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildImage(BuildContext context, bool isDark) {
    if (product.imageUrl.isEmpty) {
      return _buildImagePlaceholder(isDark);
    }

    if (product.imageUrl.startsWith('assets/')) {
      return Image.asset(
        product.imageUrl,
        fit: BoxFit.cover,
        errorBuilder: (context, error, stackTrace) =>
            _buildImagePlaceholder(isDark),
      );
    }

    final fadeDuration = AppMotion.duration(context, AppMotion.imageFade);

    return Image.network(
      product.imageUrl,
      fit: BoxFit.cover,
      cacheWidth: 450,
      frameBuilder: (context, child, frame, wasSynchronouslyLoaded) {
        if (wasSynchronouslyLoaded || fadeDuration == Duration.zero) {
          return child;
        }
        return AnimatedOpacity(
          opacity: frame == null ? 0.0 : 1.0,
          duration: fadeDuration,
          curve: AppMotion.easeOut,
          child: child,
        );
      },
      loadingBuilder: (context, child, progress) {
        if (progress == null) return child;
        return Shimmer.fromColors(
          baseColor: isDark
              ? const Color(0xFF1E293B)
              : const Color(0xFFF1F5F9),
          highlightColor: isDark
              ? const Color(0xFF334155)
              : const Color(0xFFFFFFFF),
          child: Container(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
          ),
        );
      },
      errorBuilder: (context, error, stackTrace) =>
          _buildImagePlaceholder(isDark),
    );
  }

  Widget _buildImagePlaceholder(bool isDark) {
    return Container(
      color: isDark ? const Color(0xFF0F172A) : AppTheme.lightSurfaceSubtle,
      alignment: Alignment.center,
      child: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: AppTheme.primaryBlue.withValues(alpha: isDark ? 0.14 : 0.08),
        ),
        child: const Icon(
          Icons.shopping_bag_outlined,
          color: AppTheme.primaryBlue,
          size: 20,
        ),
      ),
    );
  }
}
