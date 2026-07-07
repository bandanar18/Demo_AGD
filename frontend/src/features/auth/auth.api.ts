import { api } from '@/lib/api/client';
import { LoginInput, RegisterInput } from './auth.schemas';

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export const authApi = {
  async login(input: LoginInput): Promise<TokenPair> {
    const { data } = await api.post<TokenPair>('/auth/login', input);
    return data;
  },
  async register(input: RegisterInput): Promise<TokenPair> {
    const { data } = await api.post<TokenPair>('/auth/register', input);
    return data;
  },
  async logout(refresh_token: string): Promise<void> {
    await api.post('/auth/logout', { refresh_token });
  },
  async me(): Promise<{ sub: string; login: string; roles: string[] }> {
    const { data } = await api.post('/auth/me');
    return data;
  },
};
