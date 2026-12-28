import 'dart:async';
import '../models/user_model.dart';
import 'auth_api_service.dart';

// Authentication service supporting both REST backend and mock mode
class AuthService {
  final AuthApiService _apiService;
  final bool useRemoteBackend;

  AuthService({AuthApiService? apiService, this.useRemoteBackend = true})
    : _apiService = apiService ?? AuthApiService();

  // Sign in via remote API; explicit mock mode requires useRemoteBackend: false
  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    if (useRemoteBackend) {
      return await _apiService.login(email: email, password: password);
    }

    // Simulate network latency for explicit offline demo/test mode only
    await Future.delayed(const Duration(milliseconds: 600));

    if (email == 'student@example.com' && password == 'password123') {
      return _mockStudentSession();
    } else {
      throw Exception(
        'Invalid email or password. Use student@example.com / password123',
      );
    }
  }

  Map<String, dynamic> _mockStudentSession() {
    return {
      'token': 'mock_jwt_access_token_xyz',
      'access_token': 'mock_jwt_access_token_xyz',
      'user': {
        'id': 1,
        'email': 'student@example.com',
        'full_name': 'Bun Vathana',
        'name': 'Bun Vathana',
        'role': 'customer',
        'avatar_url': null,
      },
    };
  }

  // Register new account via remote API; explicit mock mode requires useRemoteBackend: false
  Future<Map<String, dynamic>> signUp({
    required String fullName,
    required String email,
    required String password,
  }) async {
    if (useRemoteBackend) {
      return await _apiService.signUp(
        fullName: fullName,
        email: email,
        password: password,
      );
    }

    await Future.delayed(const Duration(milliseconds: 600));
    return _mockRegisteredSession(fullName, email);
  }

  // Safely end session on backend
  Future<void> logout({String? token}) async {
    if (useRemoteBackend) {
      await _apiService.logout(token: token);
    }
  }

  // Rotate refresh token on backend
  Future<Map<String, dynamic>> refreshSession(String refreshToken) async {
    if (useRemoteBackend) {
      return await _apiService.refreshSession(refreshToken);
    }
    throw Exception('Refresh tokens require a remote backend.');
  }

  // Fetch current authenticated user profile from backend
  Future<UserModel> getProfile() async {
    if (useRemoteBackend) {
      return await _apiService.getProfile();
    }
    throw Exception('Profile refresh requires a remote backend.');
  }

  // Update password on backend
  Future<void> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    if (useRemoteBackend) {
      await _apiService.changePassword(
        currentPassword: currentPassword,
        newPassword: newPassword,
      );
      return;
    }
    await Future.delayed(const Duration(milliseconds: 200));
  }

  // Revoke all sessions on backend
  Future<void> logoutAll({String? token}) async {
    if (useRemoteBackend) {
      await _apiService.logoutAll(token: token);
    }
  }

  // Request password reset email
  Future<Map<String, dynamic>> requestPasswordReset(String email) async {
    if (useRemoteBackend) {
      return await _apiService.requestPasswordReset(email);
    }
    await Future.delayed(const Duration(milliseconds: 300));
    return {
      'message':
          'If an account exists for $email, password reset instructions have been sent.',
    };
  }

  // Validate password reset token
  Future<bool> validateResetToken(String token) async {
    if (useRemoteBackend) {
      return await _apiService.validateResetToken(token);
    }
    return token.trim().isNotEmpty;
  }

  // Confirm password reset
  Future<void> confirmPasswordReset({
    required String token,
    required String newPassword,
  }) async {
    if (useRemoteBackend) {
      await _apiService.confirmPasswordReset(
        token: token,
        newPassword: newPassword,
      );
      return;
    }
    await Future.delayed(const Duration(milliseconds: 300));
  }

  Map<String, dynamic> _mockRegisteredSession(String fullName, String email) {
    return {
      'token': 'mock_jwt_access_token_registered',
      'access_token': 'mock_jwt_access_token_registered',
      'user': {
        'id': 2,
        'email': email,
        'full_name': fullName,
        'name': fullName,
        'role': 'customer',
        'avatar_url': null,
      },
    };
  }
}
