import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface JwtClaims {
  sub: string;
  login: string;
  partner_id: string;
  roles: string[];
  exp?: number;
}

interface SessionPayload {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: JwtClaims | null;
  setSession: (payload: SessionPayload) => void;
  clear: () => void;
  hasRole: (role: string) => boolean;
  hasAnyRole: (roles: string[]) => boolean;
}

function decodeJwt(token: string): JwtClaims | null {
  try {
    const [, payload] = token.split('.');
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return json as JwtClaims;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setSession: ({ accessToken, refreshToken }) => {
        set({
          accessToken,
          refreshToken,
          user: decodeJwt(accessToken),
        });
      },
      clear: () => set({ accessToken: null, refreshToken: null, user: null }),
      hasRole: (role) => !!get().user?.roles?.includes(role),
      hasAnyRole: (roles) => {
        const userRoles = get().user?.roles ?? [];
        return roles.some((r) => userRoles.includes(r));
      },
    }),
    {
      name: 'agd.auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
      }),
    },
  ),
);
