import 'dart:async';
import 'dart:convert';
import 'dart:io' show SocketException;
import 'package:http/http.dart' as http;

import '../constants/api_endpoints.dart';
import '../utils/environment.dart';
import 'api_exceptions.dart';
import 'api_response.dart';

// Central HTTP client for network requests with auth, refresh-token rotation,
// transient GET retries, parsing, and typed error handling.
class ApiClient {
  final http.Client _httpClient;
  final int maxGetRetries;
  final Duration retryDelay;

  String? _authToken;
  int _authEpoch = 0;
  Future<bool>? _inFlightRefresh;

  void Function()? onUnauthorized;
  static void Function()? globalOnUnauthorized;

  /// Optional callback invoked once on 401 for non-auth requests.
  /// Returns `true` if a fresh access token was acquired and set on [ApiClient].
  Future<bool> Function()? onRefreshToken;
  static Future<bool> Function()? globalOnRefreshToken;

  ApiClient({
    http.Client? client,
    int? maxGetRetries,
    this.retryDelay = const Duration(milliseconds: 500),
  }) : _httpClient = client ?? http.Client(),
       maxGetRetries = maxGetRetries ?? (isFlutterTest ? 0 : 1);

  // Shared singleton instance for the app
  static final ApiClient instance = ApiClient();

  // Authentication token management
  void setAuthToken(String token) {
    _authEpoch++;
    _authToken = token;
  }

  void clearAuthToken() {
    _authEpoch++;
    _authToken = null;
  }

  String? get authToken => _authToken;
  int get authEpoch => _authEpoch;
  bool get isAuthenticated => _authToken != null && _authToken!.isNotEmpty;

  static bool _isAuthControlPath(String path) {
    return path.contains(ApiEndpoints.login) ||
        path.contains(ApiEndpoints.register) ||
        path.contains(ApiEndpoints.refreshToken) ||
        path.contains(ApiEndpoints.logout) ||
        path.contains(ApiEndpoints.forgotPassword) ||
        path.contains(ApiEndpoints.resetPassword);
  }

  static bool _isTransientGatewayStatus(int statusCode) {
    return statusCode == 502 || statusCode == 503 || statusCode == 504;
  }

  Future<bool> _attemptTokenRefresh() async {
    final handler = onRefreshToken ?? globalOnRefreshToken;
    if (handler == null) return false;

    final existing = _inFlightRefresh;
    if (existing != null) {
      return await existing;
    }

    final future = () async {
      try {
        return await handler();
      } catch (_) {
        return false;
      }
    }();
    _inFlightRefresh = future;
    try {
      return await future;
    } finally {
      if (identical(_inFlightRefresh, future)) {
        _inFlightRefresh = null;
      }
    }
  }

  // Build full request headers
  Map<String, String> _buildHeaders(Map<String, String>? customHeaders) {
    final headers = <String, String>{
      'Content-Type': 'application/json; charset=UTF-8',
      'Accept': 'application/json',
    };

    if (_authToken != null && _authToken!.isNotEmpty) {
      headers['Authorization'] = 'Bearer $_authToken';
    }

    if (customHeaders != null) {
      headers.addAll(customHeaders);
    }

    return headers;
  }

  // Build target URI supporting relative paths and query parameters
  Uri _buildUri(String path, [Map<String, dynamic>? queryParameters]) {
    final base = path.startsWith('http://') || path.startsWith('https://')
        ? path
        : '${ApiEndpoints.baseUrl}$path';

    final uri = Uri.parse(base);
    if (queryParameters == null || queryParameters.isEmpty) {
      return uri;
    }

    // Convert all query parameter values to strings
    final stringQueryParams = queryParameters.map(
      (key, value) => MapEntry(key, value.toString()),
    );

    return uri.replace(
      queryParameters: {...uri.queryParameters, ...stringQueryParams},
    );
  }

  // Generic GET request (safe to retry once on transient gateway/network failures)
  Future<ApiResponse<T>> get<T>(
    String path, {
    Map<String, dynamic>? queryParameters,
    Map<String, String>? headers,
    T Function(dynamic data)? parser,
    Duration? timeout,
    bool retryOnTransientError = true,
  }) async {
    final uri = _buildUri(path, queryParameters);
    return _sendRequest<T>(
      () => _httpClient.get(uri, headers: _buildHeaders(headers)),
      requestPath: uri.path,
      parser: parser,
      timeout: timeout,
      retryOnTransientError: retryOnTransientError,
    );
  }

  // Generic POST request (never auto-retried on transient failure to avoid duplicate mutations)
  Future<ApiResponse<T>> post<T>(
    String path, {
    dynamic body,
    Map<String, dynamic>? queryParameters,
    Map<String, String>? headers,
    T Function(dynamic data)? parser,
    Duration? timeout,
  }) async {
    final uri = _buildUri(path, queryParameters);
    final encodedBody = body != null ? jsonEncode(body) : null;
    return _sendRequest<T>(
      () => _httpClient.post(
        uri,
        headers: _buildHeaders(headers),
        body: encodedBody,
      ),
      requestPath: uri.path,
      parser: parser,
      timeout: timeout,
    );
  }

  // Generic PUT request
  Future<ApiResponse<T>> put<T>(
    String path, {
    dynamic body,
    Map<String, dynamic>? queryParameters,
    Map<String, String>? headers,
    T Function(dynamic data)? parser,
    Duration? timeout,
  }) async {
    final uri = _buildUri(path, queryParameters);
    final encodedBody = body != null ? jsonEncode(body) : null;
    return _sendRequest<T>(
      () => _httpClient.put(
        uri,
        headers: _buildHeaders(headers),
        body: encodedBody,
      ),
      requestPath: uri.path,
      parser: parser,
      timeout: timeout,
    );
  }

  // Generic PATCH request
  Future<ApiResponse<T>> patch<T>(
    String path, {
    dynamic body,
    Map<String, dynamic>? queryParameters,
    Map<String, String>? headers,
    T Function(dynamic data)? parser,
    Duration? timeout,
  }) async {
    final uri = _buildUri(path, queryParameters);
    final encodedBody = body != null ? jsonEncode(body) : null;
    return _sendRequest<T>(
      () => _httpClient.patch(
        uri,
        headers: _buildHeaders(headers),
        body: encodedBody,
      ),
      requestPath: uri.path,
      parser: parser,
      timeout: timeout,
    );
  }

  // Generic DELETE request
  Future<ApiResponse<T>> delete<T>(
    String path, {
    dynamic body,
    Map<String, dynamic>? queryParameters,
    Map<String, String>? headers,
    T Function(dynamic data)? parser,
    Duration? timeout,
  }) async {
    final uri = _buildUri(path, queryParameters);
    final encodedBody = body != null ? jsonEncode(body) : null;
    return _sendRequest<T>(
      () => _httpClient.delete(
        uri,
        headers: _buildHeaders(headers),
        body: encodedBody,
      ),
      requestPath: uri.path,
      parser: parser,
      timeout: timeout,
    );
  }

  // Internal request executor with timeout, single-flight token refresh, and safe GET retry
  Future<ApiResponse<T>> _sendRequest<T>(
    Future<http.Response> Function() requestFn, {
    required String requestPath,
    T Function(dynamic data)? parser,
    Duration? timeout,
    bool retryOnTransientError = false,
    bool hasRetriedRefresh = false,
  }) async {
    final effectiveTimeout = timeout ?? ApiEndpoints.receiveTimeout;
    final requestEpoch = _authEpoch;
    final maxAttempts = retryOnTransientError ? (1 + maxGetRetries) : 1;

    for (var attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        final response = await requestFn().timeout(effectiveTimeout);

        // Validate HTTP status
        if (response.statusCode >= 200 && response.statusCode < 300) {
          if (response.body.isEmpty) {
            return ApiResponse<T>(
              success: true,
              statusCode: response.statusCode,
            );
          }

          final decoded = jsonDecode(response.body);

          if (parser != null) {
            return ApiResponse<T>.fromJson(
              decoded,
              parser,
              statusCode: response.statusCode,
            );
          }

          return ApiResponse<T>(
            success: true,
            data: decoded as T?,
            statusCode: response.statusCode,
          );
        }

        // Transient upstream gateway error on idempotent GET: retry once after short backoff
        if (_isTransientGatewayStatus(response.statusCode) &&
            attempt < maxAttempts &&
            requestEpoch == _authEpoch) {
          if (retryDelay > Duration.zero) {
            await Future<void>.delayed(retryDelay);
          }
          continue;
        }

        // Handle 401 Unauthorized: attempt single-flight refresh before triggering logout
        if (response.statusCode == 401 && requestEpoch == _authEpoch) {
          if (!hasRetriedRefresh && !_isAuthControlPath(requestPath)) {
            final refreshed = await _attemptTokenRefresh();
            if (refreshed) {
              return await _sendRequest<T>(
                requestFn,
                requestPath: requestPath,
                parser: parser,
                timeout: timeout,
                retryOnTransientError: false,
                hasRetriedRefresh: true,
              );
            }
          }

          if (!requestPath.contains(ApiEndpoints.logout)) {
            onUnauthorized?.call();
            globalOnUnauthorized?.call();
          }
        }
        throw ApiException.fromStatusCode(response.statusCode, response.body);
      } on SocketException catch (_) {
        if (attempt < maxAttempts && requestEpoch == _authEpoch) {
          if (retryDelay > Duration.zero) {
            await Future<void>.delayed(retryDelay);
          }
          continue;
        }
        throw const NetworkException();
      } on TimeoutException catch (_) {
        if (attempt < maxAttempts && requestEpoch == _authEpoch) {
          if (retryDelay > Duration.zero) {
            await Future<void>.delayed(retryDelay);
          }
          continue;
        }
        throw const RequestTimeoutException();
      } on http.ClientException catch (e) {
        if (attempt < maxAttempts && requestEpoch == _authEpoch) {
          if (retryDelay > Duration.zero) {
            await Future<void>.delayed(retryDelay);
          }
          continue;
        }
        throw NetworkException(e.message);
      } on FormatException catch (_) {
        throw const ApiException('Invalid data format received from server.');
      } catch (e) {
        if (e is ApiException) rethrow;
        throw ApiException('Unexpected network error: $e');
      }
    }

    throw const NetworkException();
  }

  // Close the underlying client
  void dispose() {
    _httpClient.close();
  }
}
