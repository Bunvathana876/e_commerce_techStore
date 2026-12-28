import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../app/routes.dart';
import '../../../core/theme/app_motion.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/utils/page_transitions.dart';
import '../../../shared/widgets/bouncing_button.dart';
import '../../orders/models/order_model.dart';
import '../../orders/screens/order_detail_screen.dart';
import '../../orders/screens/order_tracking_screen.dart';

/// Professional order success screen for Blue Panda.
/// Displays genuine order confirmation details:
/// Total paid, payment method, delivery city, and order status.
/// No fabricated order numbers or fake delivery estimates are shown.
class OrderSuccessScreen extends StatefulWidget {
  final double grandTotal;
  final String paymentMethod;
  final String paymentStatus;
  final String addressCity;
  final String? orderId;
  final OrderModel? order;

  const OrderSuccessScreen({
    super.key,
    required this.grandTotal,
    required this.paymentMethod,
    this.paymentStatus = 'pending',
    required this.addressCity,
    this.orderId,
    this.order,
  });

  @override
  State<OrderSuccessScreen> createState() => _OrderSuccessScreenState();
}

class _OrderSuccessScreenState extends State<OrderSuccessScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animController;
  late final Animation<double> _scaleAnimation;

  @override
  void initState() {
    super.initState();
    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 300),
    );

    _scaleAnimation = CurvedAnimation(
      parent: _animController,
      curve: AppMotion.easeOut,
    );

    HapticFeedback.mediumImpact();
    _animController.forward();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (AppMotion.reduceMotion(context)) {
      _animController.value = 1.0;
    }
  }

  bool get _resolvedIsPaid {
    final raw = (widget.order?.paymentStatus ?? widget.paymentStatus)
        .trim()
        .toLowerCase();
    return raw == 'paid';
  }

  bool get _isCodMethod {
    final method = widget.paymentMethod.toLowerCase();
    return method.contains('cod') || method.contains('cash');
  }

  @override
  void dispose() {
    _animController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark
          ? const Color(0xFF0B0F19)
          : const Color(0xFFF8FAFC),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            physics: const BouncingScrollPhysics(),
            padding: const EdgeInsets.symmetric(
              horizontal: 24.0,
              vertical: 20.0,
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const SizedBox(height: 10),

                // Crisp animated confirmation emblem
                FadeTransition(
                  opacity: _scaleAnimation,
                  child: ScaleTransition(
                    scale: Tween<double>(begin: 0.88, end: 1.0)
                        .animate(_scaleAnimation),
                    child: Container(
                      width: 84,
                      height: 84,
                      decoration: BoxDecoration(
                        color: AppTheme.successSoft(isDark),
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: AppTheme.successGreen.withValues(alpha: 0.28),
                          width: 1.5,
                        ),
                      ),
                      child: const Center(
                        child: Icon(
                          Icons.check_rounded,
                          color: AppTheme.successGreen,
                          size: 40,
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 22),

                // Success title & message
                Text(
                  'Order Placed Successfully!',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                    color: AppTheme.textPrimary(isDark),
                    letterSpacing: -0.4,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  'Thank you for your purchase. We are preparing your items for delivery.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 14,
                    height: 1.45,
                    color: AppTheme.textMuted(isDark),
                  ),
                ),
                const SizedBox(height: 24),

                // Real order receipt summary card
                TweenAnimationBuilder<double>(
                  tween: Tween<double>(begin: 0.0, end: 1.0),
                  duration: AppMotion.duration(
                    context,
                    const Duration(milliseconds: 280),
                  ),
                  curve: AppMotion.easeOut,
                  builder: (context, value, child) => Opacity(
                    opacity: value,
                    child: Transform.translate(
                      offset: Offset(0, (1.0 - value) * 12),
                      child: child,
                    ),
                  ),
                  child: Container(
                    padding: const EdgeInsets.all(18),
                    decoration: AppTheme.cardDecoration(isDark, radius: 18),
                    child: Column(
                      children: [
                        if (widget.orderId != null &&
                            widget.orderId!.isNotEmpty) ...[
                          _infoRow(
                            'Order ID',
                            widget.orderId!,
                            isBold: true,
                            isDark: isDark,
                          ),
                          Divider(
                            height: 20,
                            color: isDark
                                ? const Color(0xFF253248)
                                : const Color(0xFFF1F5F9),
                          ),
                        ],
                        _infoRow(
                          'Order Status',
                          widget.order?.displayStatus ?? 'Pending',
                          valueColor: const Color(0xFF10B981),
                          isBold: true,
                          isDark: isDark,
                        ),
                        Divider(
                          height: 20,
                          color: isDark
                              ? const Color(0xFF253248)
                              : const Color(0xFFF1F5F9),
                        ),
                        _infoRow(
                          'Payment Status',
                          _resolvedIsPaid
                              ? 'Paid'
                              : _isCodMethod
                              ? 'Unpaid (Cash on Delivery)'
                              : 'Pending Verification',
                          valueColor: _resolvedIsPaid
                              ? const Color(0xFF10B981)
                              : const Color(0xFFD97706),
                          isBold: true,
                          isDark: isDark,
                        ),
                        Divider(
                          height: 20,
                          color: isDark
                              ? const Color(0xFF253248)
                              : const Color(0xFFF1F5F9),
                        ),
                        _infoRow(
                          _resolvedIsPaid ? 'Total Paid' : 'Order Total',
                          '\$${widget.grandTotal.toStringAsFixed(2)}',
                          valueColor: const Color(0xFF2563EB),
                          isBold: true,
                          isDark: isDark,
                        ),
                        Divider(
                          height: 20,
                          color: isDark
                              ? const Color(0xFF253248)
                              : const Color(0xFFF1F5F9),
                        ),
                        _infoRow(
                          'Payment Method',
                          widget.paymentMethod,
                          isDark: isDark,
                        ),
                        Divider(
                          height: 20,
                          color: isDark
                              ? const Color(0xFF253248)
                              : const Color(0xFFF1F5F9),
                        ),
                        _infoRow(
                          'Delivering To',
                          widget.addressCity,
                          isDark: isDark,
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 24),

                // Live Track Delivery button (Primary CTA when order is present)
                if (widget.order != null) ...[
                  BouncingButton(
                    key: const Key('track_delivery_button'),
                    onTap: () {
                      Navigator.of(context).push(
                        SmoothPageRoute(
                          page: OrderTrackingScreen(order: widget.order!),
                        ),
                      );
                    },
                    child: Container(
                      height: 52,
                      decoration: AppTheme.primaryButtonDecoration(isDark),
                      alignment: Alignment.center,
                      child: const Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.local_shipping_outlined,
                            color: Colors.white,
                            size: 19,
                          ),
                          SizedBox(width: 8),
                          Text(
                            'Track Live Delivery',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),

                  BouncingButton(
                    key: const Key('view_order_details_button'),
                    onTap: () {
                      Navigator.of(context).push(
                        SmoothPageRoute(
                          page: OrderDetailScreen(order: widget.order!),
                        ),
                      );
                    },
                    child: Container(
                      height: 50,
                      decoration: AppTheme.secondaryButtonDecoration(
                        isDark,
                        borderColor: AppTheme.border(isDark),
                      ),
                      alignment: Alignment.center,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.receipt_long_outlined,
                            color: AppTheme.textPrimary(isDark),
                            size: 18,
                          ),
                          const SizedBox(width: 8),
                          Text(
                            'View Order Details',
                            style: TextStyle(
                              color: AppTheme.textPrimary(isDark),
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                ],

                // Continue Shopping action button (Primary if no order object, subtle secondary otherwise)
                BouncingButton(
                  key: const Key('continue_shopping_button'),
                  onTap: () {
                    Navigator.pushNamedAndRemoveUntil(
                      context,
                      AppRoutes.mainNav,
                      (route) => false,
                    );
                  },
                  child: Container(
                    height: 50,
                    decoration: widget.order == null
                        ? AppTheme.primaryButtonDecoration(isDark)
                        : BoxDecoration(
                            color: AppTheme.surfaceSubtle(isDark),
                            borderRadius: BorderRadius.circular(
                              AppTheme.radiusMd,
                            ),
                          ),
                    alignment: Alignment.center,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              Icons.storefront_outlined,
                              color: widget.order == null
                                  ? Colors.white
                                  : AppTheme.textPrimary(isDark),
                              size: 18,
                            ),
                            const SizedBox(width: 8),
                            Text(
                              'Continue Shopping',
                              style: TextStyle(
                                color: widget.order == null
                                    ? Colors.white
                                    : AppTheme.textPrimary(isDark),
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // Key-value metadata row with flexible wrapping
  Widget _infoRow(
    String label,
    String value, {
    bool isBold = false,
    Color? valueColor,
    bool isDark = false,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w500,
            color: isDark ? Colors.grey.shade400 : const Color(0xFF64748B),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            value,
            textAlign: TextAlign.end,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 13.5,
              fontWeight: isBold ? FontWeight.w700 : FontWeight.w600,
              fontFeatures: AppTheme.tabularFigures,
              color: valueColor ?? AppTheme.textPrimary(isDark),
            ),
          ),
        ),
      ],
    );
  }
}
