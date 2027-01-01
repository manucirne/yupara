import { request } from './client';
import type { CurrentUser } from './types';

type LoginResponse = { email: string; csrf_token: string; must_change_password: boolean };

export function login(email: string, password: string): Promise<LoginResponse> {
  return request<LoginResponse>('/api/auth/login', { method: 'POST', body: { email, password } });
}

export function logout(): Promise<void> {
  return request<void>('/api/auth/logout', { method: 'POST' });
}

export function me(): Promise<CurrentUser> {
  return request<CurrentUser>('/api/auth/me');
}

export function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return request<void>('/api/auth/password', {
    method: 'PUT',
    body: { current_password: currentPassword, new_password: newPassword },
  });
}
