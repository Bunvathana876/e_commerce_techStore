import 'package:flutter/material.dart';
import '../../../../core/theme/app_motion.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/bouncing_button.dart';
import '../models/category_model.dart';

// Horizontal list of category chips
class CategoryChipBar extends StatelessWidget {
  final List<CategoryModel> categories;
  final int selectedId;
  final ValueChanged<int> onSelect;

  const CategoryChipBar({
    super.key,
    required this.categories,
    required this.selectedId,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return SizedBox(
      height: 42,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 20),
        itemCount: categories.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (context, index) {
          final category = categories[index];
          final isSelected = selectedId == category.id;

          return BouncingButton(
            onTap: () => onSelect(category.id),
            child: AnimatedContainer(
              duration: AppMotion.duration(context, AppMotion.micro),
              curve: AppMotion.easeOut,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              decoration: BoxDecoration(
                color: isSelected
                    ? AppTheme.primaryBlue
                    : AppTheme.cardBg(isDark),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: isSelected
                      ? AppTheme.primaryBlue
                      : AppTheme.border(isDark),
                ),
              ),
              child: Text(
                category.name,
                style: TextStyle(
                  color: isSelected
                      ? Colors.white
                      : AppTheme.textSecondary(isDark),
                  fontWeight: isSelected ? FontWeight.w700 : FontWeight.w600,
                  fontSize: 13,
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}
