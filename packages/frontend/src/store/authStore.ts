/**
 * Authentication Store
 *
 * Manages user authentication state including:
 * - User session and JWT token
 * - Login / logout via GraphQL mutations
 * - Persisted session across page reloads
 */

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { gql } from '@apollo/client';
import { apolloClient } from '@/graphql/apollo-client';

// ── GraphQL mutations ─────────────────────────────────────────────────────────

const LOGIN_MUTATION = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      token
      user {
        id
        email
        name
        role
      }
    }
  }
`;

const REGISTER_MUTATION = gql`
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      token
      user {
        id
        email
        name
        role
      }
    }
  }
`;

const GENERATE_API_KEY_MUTATION = gql`
  mutation GenerateApiKey {
    generateApiKey {
      apiKey
    }
  }
`;

const REVOKE_API_KEY_MUTATION = gql`
  mutation RevokeApiKey {
    revokeApiKey
  }
`;

// ── Types ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user' | 'viewer';
  avatar?: string;
}

interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  token: string | null;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  generateApiKey: () => Promise<string>;
  revokeApiKey: () => Promise<void>;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  clearAuth: () => void;
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      (set, get) => ({
        isAuthenticated: false,
        user: null,
        token: null,

        login: async (email: string, password: string) => {
          const { data, errors } = await apolloClient.mutate({
            mutation: LOGIN_MUTATION,
            variables: { input: { email, password } },
          });

          if (errors?.length) {
            throw new Error(errors[0].message);
          }

          const { token, user } = data.login;

          // Store the token so subsequent Apollo requests are authenticated
          set({
            isAuthenticated: true,
            user: {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role,
            },
            token,
          });
        },

        register: async (email: string, password: string, name: string) => {
          const { data, errors } = await apolloClient.mutate({
            mutation: REGISTER_MUTATION,
            variables: { input: { email, password, name } },
          });

          if (errors?.length) {
            throw new Error(errors[0].message);
          }

          const { token, user } = data.register;

          set({
            isAuthenticated: true,
            user: {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role,
            },
            token,
          });
        },

        logout: () => {
          apolloClient.clearStore();
          set({
            isAuthenticated: false,
            user: null,
            token: null,
          });
        },

        generateApiKey: async () => {
          const { data, errors } = await apolloClient.mutate({
            mutation: GENERATE_API_KEY_MUTATION,
          });

          if (errors?.length) {
            throw new Error(errors[0].message);
          }

          return data.generateApiKey.apiKey as string;
        },

        revokeApiKey: async () => {
          const { errors } = await apolloClient.mutate({
            mutation: REVOKE_API_KEY_MUTATION,
          });

          if (errors?.length) {
            throw new Error(errors[0].message);
          }
        },

        setUser: (user: User) => {
          set({ user, isAuthenticated: true });
        },

        setToken: (token: string) => {
          set({ token });
        },

        clearAuth: () => {
          apolloClient.clearStore();
          set({
            isAuthenticated: false,
            user: null,
            token: null,
          });
        },
      }),
      {
        name: 'grantfox-auth-store',
        partialize: (state) => ({
          isAuthenticated: state.isAuthenticated,
          user: state.user,
          token: state.token,
        }),
      }
    ),
    { name: 'GrantfoxAuthStore' }
  )
);
