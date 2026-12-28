import '../../../core/constants/api_endpoints.dart';
import '../../../core/network/api_client.dart';
import '../models/user_model.dart';

// Authentication service connecting to REST backend
class AuthApiService {
  final ApiClient _client;

  AuthApiService({ApiClient? client}) : _client = client ?? ApiClient.instance;

  // Sign in with email and password
  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    final response = await _client.post<Map<String, dynamic>>(
      ApiEndpoints.login,
      body: {
        'email': email,
        'password': password,
        'use_refresh_tokens': true,
      },
      parser: (data) => Map<String, dynamic>.from(data as Map),
    );

    final data = response.data ?? {};
    final token = data['token'] ?? data['access_token'];
    if (token != null) {
      data['token'] = token;
      _client.setAuthToken(token.toString());
    }

    return data;
  }

  // Register new user account
  Future<Map<String, dynamic>> signUp({
    required String fullName,
    required String email,
    required String password,
  }) async {
    final response = await _client.post<Map<String, dynamic>>(
      ApiEndpoints.register,
      body: {
        'name': fullName,
        'full_name': fullName,
        'email': email,
        'password': password,
        'use_refresh_tokens': true,
      },
      parser: (data) => Map<String, dynamic>.from(data as Map),
    );

    final data = response.data ?? {};
    final token = data['token'] ?? data['access_token'];
    if (token != null) {
      data['token'] = token;
      _client.setAuthToken(token.toString());
    }

    return data;
  }

  // Fetch authenticated user profile
  Future<UserModel> getProfile() async {
    final response = await _client.get<UserModel>(
      ApiEndpoints.me,
      parser: (data) => UserModel.fromJson(data as Map<String, dynamic>),
    );

    if (response.data == null) {
      throw Exception('Failed to load user profile');
    }

    return response.data!;
  }

  // Invalidate current session on backend
  Future<void> logout({String? token}) async {
    final tokenToRevoke = token ?? _client.authToken;
    if (tokenToRevoke == null || tokenToRevoke.isEmpty) return;
    await _client.post<dynamic>(
      ApiEndpoints.logout,
      headers: {'Authorization': 'Bearer $tokenToRevoke'},
      timeout: const Duration(seconds: 5),
    );
  }

  // Rotate refresh token and obtain fresh access/refresh token pair
  Future<Map<String, dynamic>> refreshSession(String refreshToken) async {
    final response = await _client.post<Map<String, dynamic>>(
      ApiEndpoints.refreshToken,
      body: {'refresh_token': refreshToken},
      parser: (data) => Map<String, dynamic>.from(data as Map),
    );
    final data = response.data ?? {};
    final token = data['token'] ?? data['access_token'];
    if (token != null) {
      data['token'] = token;
      _client.setAuthToken(token.toString());
    }
    return data;
  }

  // Update password for the currently signed-in account
  Future<void> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    await _client.put<dynamic>(
      ApiEndpoints.changePassword,
      body: {
        'current_password': currentPassword,
        'new_password': newPassword,
      },
    );
  }

  // Revoke all active sessions for the current account across all devices
  Future<void> logoutAll({String? token}) async {
    final tokenToRevoke = token ?? _client.authToken;
    if (tokenToRevoke == null || tokenToRevoke.isEmpty) return;
    await _client.post<dynamic>(
      ApiEndpoints.logoutAll,
      headers: {'Authorization': 'Bearer $tokenToRevoke'},
      timeout: const Duration(seconds: 8),
    );
  }

  // Request password reset link/token via email
  Future<Map<String, dynamic>> requestPasswordReset(String email) async {
    final response = await _client.post<Map<String, dynamic>>(
      ApiEndpoints.forgotPassword,
      body: {'email': email.trim(), 'client': 'mobile'},
      parser: (data) =>
          data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{},
    );
    return {
      'message': response.message,
      ...?response.data,
    };
  }

  // Validate password reset token before rendering/submitting new password
  Future<bool> validateResetToken(String token) async {
    final response = await _client.post<Map<String, dynamic>>(
      ApiEndpoints.validateResetToken,
      body: {'token': token.trim()},
      parser: (data) =>
          data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{},
    );
    return response.data?['valid'] == true;
  }

  // Confirm password reset using issued token and new password
  Future<void> confirmPasswordReset({
    required String token,
    required String newPassword,
  }) async {
    await _client.post<dynamic>(
      ApiEndpoints.resetPassword,
      body: {'token': token.trim(), 'new_password': newPassword},
    );
  }
}
