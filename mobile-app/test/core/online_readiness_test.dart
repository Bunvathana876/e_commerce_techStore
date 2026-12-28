import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:e_commerc_mobile_app/core/constants/api_endpoints.dart';
import 'package:e_commerc_mobile_app/core/network/api_client.dart';
import 'package:e_commerc_mobile_app/core/network/api_exceptions.dart';
import 'package:e_commerc_mobile_app/features/auth/models/user_model.dart';
import 'package:e_commerc_mobile_app/features/auth/providers/auth_provider.dart';
import 'package:e_commerc_mobile_app/features/auth/services/auth_api_service.dart';
import 'package:e_commerc_mobile_app/features/auth/services/auth_service.dart';
import 'package:e_commerc_mobile_app/features/cart/providers/cart_provider.dart';
import 'package:e_commerc_mobile_app/features/cart/services/cart_api_service.dart';
import 'package:e_commerc_mobile_app/features/products/models/product_model.dart';
import 'package:e_commerc_mobile_app/features/products/providers/product_provider.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  const sampleUser = UserModel(
    id: 7,
    email: 'shopper@bluepanda.shop',
    fullName: 'Online Shopper',
    role: 'customer',
  );

  setUp(() {
    AuthProvider.clearLogoutListeners();
    AuthProvider.clearLoginListeners();
    ApiClient.instance.clearAuthToken();
    ApiClient.instance.onUnauthorized = null;
    ApiClient.globalOnUnauthorized = null;
    ApiClient.instance.onRefreshToken = null;
    ApiClient.globalOnRefreshToken = null;
    ApiEndpoints.resetBaseUrl();
  });

  tearDown(() {
    AuthProvider.clearLogoutListeners();
    AuthProvider.clearLoginListeners();
    ApiClient.instance.clearAuthToken();
    ApiClient.instance.onUnauthorized = null;
    ApiClient.globalOnUnauthorized = null;
    ApiClient.instance.onRefreshToken = null;
    ApiClient.globalOnRefreshToken = null;
    ApiEndpoints.resetBaseUrl();
  });

  group('Online Readiness — Session Refresh & Resilience', () {
    test(
      'Concurrent 401s trigger single-flight refresh-token rotation and replay requests',
      () async {
        SharedPreferences.setMockInitialValues({});
        final prefs = await SharedPreferences.getInstance();

        var refreshCalls = 0;
        var ordersCalls = 0;
        var profileCalls = 0;

        final mockHttp = MockClient((request) async {
          if (request.url.path == ApiEndpoints.login) {
            final body = jsonDecode(request.body) as Map<String, dynamic>;
            expect(body['use_refresh_tokens'], isTrue);
            return http.Response(
              jsonEncode({
                'success': true,
                'data': {
                  'access_token': 'expired-access-1',
                  'refresh_token': 'refresh-token-1',
                  'user': sampleUser.toJson(),
                },
              }),
              200,
            );
          }

          if (request.url.path == ApiEndpoints.refreshToken) {
            refreshCalls++;
            final body = jsonDecode(request.body) as Map<String, dynamic>;
            expect(body['refresh_token'], 'refresh-token-1');
            await Future<void>.delayed(const Duration(milliseconds: 20));
            return http.Response(
              jsonEncode({
                'success': true,
                'data': {
                  'access_token': 'fresh-access-2',
                  'refresh_token': 'refresh-token-2',
                },
              }),
              200,
            );
          }

          final authHeader = request.headers['Authorization'];
          if (request.url.path == ApiEndpoints.orders) {
            ordersCalls++;
            if (authHeader != 'Bearer fresh-access-2') {
              return http.Response('{"detail": "Token expired"}', 401);
            }
            return http.Response(
              jsonEncode({'success': true, 'data': []}),
              200,
            );
          }

          if (request.url.path == ApiEndpoints.me) {
            profileCalls++;
            if (authHeader != 'Bearer fresh-access-2') {
              return http.Response('{"detail": "Token expired"}', 401);
            }
            return http.Response(
              jsonEncode({'success': true, 'data': sampleUser.toJson()}),
              200,
            );
          }

          return http.Response('{}', 404);
        });

        final client = ApiClient(
          client: mockHttp,
          maxGetRetries: 1,
          retryDelay: Duration.zero,
        );
        final authProvider = AuthProvider(
          authService: AuthService(apiService: AuthApiService(client: client)),
          initialPrefs: prefs,
        );

        final loggedIn = await authProvider.login(
          'shopper@bluepanda.shop',
          'Password123!',
        );
        expect(loggedIn, isTrue);
        expect(authProvider.refreshToken, 'refresh-token-1');
        expect(prefs.getString('auth_refresh_token'), 'refresh-token-1');

        // Fire two protected requests simultaneously while access token is expired
        final results = await Future.wait([
          client.get<dynamic>(ApiEndpoints.orders),
          client.get<dynamic>(ApiEndpoints.me),
        ]);

        expect(results[0].success, isTrue);
        expect(results[1].success, isTrue);
        expect(refreshCalls, 1); // Single-flight lock prevented duplicate rotation
        expect(ordersCalls, 2);
        expect(profileCalls, 2);
        expect(authProvider.token, 'fresh-access-2');
        expect(authProvider.refreshToken, 'refresh-token-2');
        expect(prefs.getString('auth_token'), 'fresh-access-2');
        expect(prefs.getString('auth_refresh_token'), 'refresh-token-2');
        expect(authProvider.isAuthenticated, isTrue);

        authProvider.dispose();
        client.dispose();
      },
    );

    test(
      'GET retries once on transient 503 cold start while POST never retries',
      () async {
        var getCalls = 0;
        var postCalls = 0;

        final mockHttp = MockClient((request) async {
          if (request.method == 'GET') {
            getCalls++;
            if (getCalls == 1) {
              return http.Response('Service waking up', 503);
            }
            return http.Response(
              jsonEncode({'success': true, 'data': {'ok': true}}),
              200,
            );
          }

          postCalls++;
          return http.Response('Service unavailable', 503);
        });

        final client = ApiClient(
          client: mockHttp,
          maxGetRetries: 1,
          retryDelay: Duration.zero,
        );

        final getResponse = await client.get<Map<String, dynamic>>(
          '/api/v1/products',
          parser: (d) => Map<String, dynamic>.from(d as Map),
        );
        expect(getResponse.success, isTrue);
        expect(getCalls, 2);

        await expectLater(
          client.post<dynamic>('/api/v1/orders', body: {'items': []}),
          throwsA(isA<ServerException>()),
        );
        expect(postCalls, 1); // Non-idempotent POST must never auto-retry

        client.dispose();
      },
    );

    test(
      'normalizeImageUrl upgrades same-origin http URLs when backend uses https',
      () {
        ApiEndpoints.setBaseUrl('https://api.bluepanda.shop');
        final upgraded = ApiEndpoints.normalizeImageUrl(
          'http://api.bluepanda.shop/uploads/products/shoe.webp',
        );
        expect(upgraded, 'https://api.bluepanda.shop/uploads/products/shoe.webp');
      },
    );

    test(
      'ProductProvider.loadRemoteFavorites syncs saved wishlist items from backend',
      () async {
        final mockHttp = MockClient((request) async {
          expect(request.url.path, ApiEndpoints.favorites);
          return http.Response(
            jsonEncode({
              'success': true,
              'data': [
                {'id': 1, 'product_id': 202},
              ],
            }),
            200,
          );
        });

        final client = ApiClient(
          client: mockHttp,
          maxGetRetries: 1,
          retryDelay: Duration.zero,
        );
        client.setAuthToken('valid-token');

        final provider = ProductProvider(
          initialProducts: const [
            ProductModel(
              id: 101,
              name: 'Item A',
              description: 'Desc',
              price: 10,
              rating: 4.5,
              reviewCount: 2,
              categoryId: 1,
              imageUrl: '',
            ),
            ProductModel(
              id: 202,
              name: 'Item B',
              description: 'Desc',
              price: 20,
              rating: 4.8,
              reviewCount: 5,
              categoryId: 1,
              imageUrl: '',
            ),
          ],
        );

        await provider.loadRemoteFavorites(client: client);
        expect(provider.favoriteProducts.map((p) => p.id).toList(), [202]);

        provider.dispose();
        client.dispose();
      },
    );

    test(
      'CartProvider loads live available coupons and public shipping settings from backend',
      () async {
        final mockHttp = MockClient((request) async {
          if (request.url.path == ApiEndpoints.publicSettings) {
            return http.Response(
              jsonEncode({
                'success': true,
                'data': {
                  'free_shipping_min': 75.0,
                  'standard_shipping_fee': 4.5,
                },
              }),
              200,
            );
          }
          if (request.url.path == ApiEndpoints.couponsAvailable) {
            return http.Response(
              jsonEncode({
                'success': true,
                'data': [
                  {'code': 'launch15'},
                  {'code': 'VIP25'},
                ],
              }),
              200,
            );
          }
          return http.Response('{}', 404);
        });

        final client = ApiClient(
          client: mockHttp,
          maxGetRetries: 1,
          retryDelay: Duration.zero,
        );
        final cartProvider = CartProvider(
          cartApiService: CartApiService(client: client),
        );

        await cartProvider.loadPublicShippingSettings();
        await cartProvider.loadAvailableCoupons();

        expect(cartProvider.freeShippingMin, 75.0);
        expect(cartProvider.standardShippingFee, 4.5);
        expect(cartProvider.availableCoupons, ['LAUNCH15', 'VIP25']);

        cartProvider.dispose();
        client.dispose();
      },
    );
  });
}
