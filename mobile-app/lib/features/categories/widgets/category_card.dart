import 'package:flutter/material.dart';
import 'package:shimmer/shimmer.dart';
import '../../../../core/theme/app_motion.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/bouncing_button.dart';
import '../models/category_model.dart';

/// Photo-focused category card with consistent aspect ratio,
/// clear category title, subtle navigation chevron, and verified item count.
class CategoryCard extends StatelessWidget {
  final CategoryModel category;
  final VoidCallback onTap;

  const CategoryCard({
    super.key,
    required this.category,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return BouncingButton(
      onTap: onTap,
      scaleFactor: 0.98,
      child: Container(
        decoration: AppTheme.cardDecoration(isDark, radius: 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            // 1. Photographic Thumbnail with Consistent Aspect Ratio
            ClipRRect(
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(15),
              ),
              child: AspectRatio(
                aspectRatio: 1.4,
                child: DecoratedBox(
                  position: DecorationPosition.foreground,
                  decoration: BoxDecoration(
                    border: Border(
                      bottom: BorderSide(
                        color: AppTheme.border(isDark).withValues(
                          alpha: isDark ? 0.45 : 0.65,
                        ),
                        width: 0.7,
                      ),
                    ),
                  ),
                  child: category.imageUrl.isNotEmpty
                      ? Image.network(
                          category.imageUrl,
                          fit: BoxFit.cover,
                          cacheWidth: 400,
                          frameBuilder: (
                            context,
                            child,
                            frame,
                            wasSynchronouslyLoaded,
                          ) {
                            final fadeDuration = AppMotion.duration(
                              context,
                              AppMotion.imageFade,
                            );
                            if (wasSynchronouslyLoaded ||
                                fadeDuration == Duration.zero) {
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
                            if (progress == null) {
                              return child;
                            }
                            return Shimmer.fromColors(
                              baseColor: AppTheme.surfaceSubtle(isDark),
                              highlightColor: isDark
                                  ? const Color(0xFF334155)
                                  : Colors.white,
                              child: Container(
                                color: AppTheme.surfaceSubtle(isDark),
                              ),
                            );
                          },
                          errorBuilder: (_, _, _) => _buildFallback(isDark),
                        )
                      : _buildFallback(isDark),
                ),
              ),
            ),

            // 2. Category Details with Name & Minimal Navigation Arrow
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 10, 10, 10),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          category.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w700,
                            letterSpacing: -0.2,
                            color: AppTheme.textPrimary(isDark),
                          ),
                        ),
                        if (category.itemCount > 0) ...[
                          const SizedBox(height: 2),
                          Text(
                            '${category.itemCount} items',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w500,
                              fontFeatures: AppTheme.tabularFigures,
                              color: AppTheme.textMuted(isDark),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(width: 6),
                  Container(
                    width: 26,
                    height: 26,
                    decoration: BoxDecoration(
                      color: AppTheme.surfaceSubtle(isDark),
                      shape: BoxShape.circle,
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      Icons.arrow_forward_rounded,
                      size: 13,
                      color: AppTheme.textSecondary(isDark),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFallback(bool isDark) {
    return Container(
      color: AppTheme.surfaceSubtle(isDark),
      alignment: Alignment.center,
      child: Icon(
        Icons.category_outlined,
        size: 28,
        color: AppTheme.textMuted(isDark),
      ),
    );
  }
}
