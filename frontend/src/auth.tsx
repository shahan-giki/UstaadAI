import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from './api/endpoints';
import { ApiError } from './api/client';
import type { User } from './api/types';
import { LOGOUT_TO } from './portal';

/** A visitor with no session cookie is unauthenticated. Nothing in storage starts a user. */
export type Session =
  | { status: 'loading' }
  | { status: 'unauthenticated' }
  | { status: 'authenticated'; user: User };

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return (await api.me()).user;
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 60_000,
  });
}

export function useSession(): Session {
  const me = useMe();
  if (me.isLoading) return { status: 'loading' };
  if (!me.data) return { status: 'unauthenticated' };
  return { status: 'authenticated', user: me.data };
}

export function useLogout() {
  const qc = useQueryClient();
  const nav = useNavigate();
  return useMutation({
    mutationFn: api.logout,
    onSettled: () => {
      qc.clear();
      nav(LOGOUT_TO, { replace: true });
    },
  });
}

export function useAppConfig() {
  return useQuery({ queryKey: ['config'], queryFn: api.config, staleTime: Infinity });
}
