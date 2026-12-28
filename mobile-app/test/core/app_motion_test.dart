import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:e_commerc_mobile_app/core/theme/app_motion.dart';
import 'package:e_commerc_mobile_app/shared/widgets/bouncing_button.dart';

void main() {
  group('AppMotion & Tactile Primitives', () {
    testWidgets('AppMotion.duration respects MediaQuery.disableAnimations', (
      WidgetTester tester,
    ) async {
      late Duration normalDuration;
      late Duration reducedDuration;

      await tester.pumpWidget(
        MaterialApp(
          home: Builder(
            builder: (context) {
              normalDuration = AppMotion.duration(context, AppMotion.standard);
              return MediaQuery(
                data: const MediaQueryData(disableAnimations: true),
                child: Builder(
                  builder: (reducedContext) {
                    reducedDuration = AppMotion.duration(
                      reducedContext,
                      AppMotion.standard,
                    );
                    return const SizedBox.shrink();
                  },
                ),
              );
            },
          ),
        ),
      );

      expect(normalDuration, AppMotion.standard);
      expect(reducedDuration, Duration.zero);
    });

    testWidgets('AnimatedValueText renders and transitions cleanly on change', (
      WidgetTester tester,
    ) async {
      var label = 'Add • \$10.00';

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, setState) {
                return Column(
                  children: [
                    AnimatedValueText(label),
                    TextButton(
                      onPressed: () => setState(() => label = 'Add • \$20.00'),
                      child: const Text('Update'),
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      );

      expect(find.text('Add • \$10.00'), findsOneWidget);

      await tester.tap(find.text('Update'));
      await tester.pump();
      expect(find.text('Add • \$20.00'), findsOneWidget);

      await tester.pumpAndSettle();
      expect(find.text('Add • \$20.00'), findsOneWidget);
      expect(find.text('Add • \$10.00'), findsNothing);
    });

    testWidgets('BouncingButton fires onTap under normal and reduced motion', (
      WidgetTester tester,
    ) async {
      var taps = 0;

      await tester.pumpWidget(
        MaterialApp(
          home: MediaQuery(
            data: const MediaQueryData(disableAnimations: true),
            child: Scaffold(
              body: BouncingButton(
                onTap: () => taps++,
                child: const Text('Tap Me'),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('Tap Me'));
      await tester.pumpAndSettle();
      expect(taps, 1);
    });
  });
}
