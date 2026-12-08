import { useCallback, useEffect, useRef, useState } from 'react';

import {
   getCurrentUser,
   login as loginRequest,
   logout as logoutRequest,
   register as registerRequest,
   updateProfile as updateProfileRequest,
   changePassword as changePasswordRequest,
} from '@/features/auth/api/auth-client';
import type { AppUser } from '@/features/auth/types/user';

function toErrorMessage(error: unknown): string {
   if (error instanceof Error) {
      return error.message;
   }

   return 'Something went wrong. Please try again.';
}

type LoginInput = {
   email: string;
   password: string;
};

type RegisterInput = {
   email: string;
   password: string;
   name: string;
   dateOfBirth: string;
   phone: string;
};

type UpdateProfileInput = {
   email: string;
   name: string;
   phone: string;
};

type ChangePasswordInput = {
   currentPassword: string;
   newPassword: string;
};

export type AuthActionResult =
   | { success: true }
   | { success: false; error: string };

type UseAuthReturn = {
   user: AppUser | null;
   isLoading: boolean;
   isAuthenticating: boolean;
   error: string | null;
   login: (input: LoginInput) => Promise<AuthActionResult>;
   register: (input: RegisterInput) => Promise<AuthActionResult>;
   logout: () => Promise<void>;
   updateProfile: (input: UpdateProfileInput) => Promise<AuthActionResult>;
   changePassword: (input: ChangePasswordInput) => Promise<AuthActionResult>;
   resetError: () => void;
};

export function useAuth(): UseAuthReturn {
   const [user, setUser] = useState<AppUser | null>(null);
   const [isLoading, setIsLoading] = useState(true);
   const [isAuthenticating, setIsAuthenticating] = useState(false);
   const [error, setError] = useState<string | null>(null);
   const userRef = useRef<AppUser | null>(null);

   useEffect(() => {
      userRef.current = user;
   }, [user]);

   useEffect(() => {
      let mounted = true;

      (async () => {
         try {
            const currentUser = await getCurrentUser();

            if (mounted) {
               setUser(currentUser);
            }
         } catch (error) {
            if (mounted) {
               setError(toErrorMessage(error));
            }
         } finally {
            if (mounted) {
               setIsLoading(false);
            }
         }
      })();

      return () => {
         mounted = false;
      };
   }, []);

   useEffect(() => {
      if (typeof window === 'undefined') {
         return;
      }

      const handleUnauthorized = () => {
         void logoutRequest().catch(() => {
            // Ignore logout errors triggered by unauthorized responses.
         });
         if (!userRef.current) {
            setIsAuthenticating(false);
            return;
         }

         setError('Your session has expired. Please sign in again.');
         setUser(null);
         userRef.current = null;
         setIsAuthenticating(false);
      };

      window.addEventListener('auth:unauthorized', handleUnauthorized);

      return () => {
         window.removeEventListener('auth:unauthorized', handleUnauthorized);
      };
   }, []);

   useEffect(() => {
      if (typeof window === 'undefined') {
         return;
      }

      if (!userRef.current) {
         return;
      }

      let logoutDispatched = false;

      const resolveLogoutUrl = () => {
         try {
            return new URL(
               '/api/auth/logout',
               window.location.origin
            ).toString();
         } catch {
            return '/api/auth/logout';
         }
      };

      const sendLogout = () => {
         if (logoutDispatched || !userRef.current) {
            return;
         }

         logoutDispatched = true;
         const logoutUrl = resolveLogoutUrl();

         try {
            if (typeof navigator !== 'undefined' && 'sendBeacon' in navigator) {
               const payload = new Blob([], { type: 'application/json' });
               navigator.sendBeacon(logoutUrl, payload);
               return;
            }
         } catch {
            // Ignore sendBeacon failures and fall back to fetch.
         }

         try {
            void fetch(logoutUrl, {
               method: 'POST',
               credentials: 'include',
               keepalive: true,
               headers: {
                  Accept: 'application/json',
               },
            });
         } catch {
            // Ignore network errors triggered during page teardown.
         }
      };

      const handleBeforeUnload = () => {
         sendLogout();
      };

      const handlePageHide = (event: Event) => {
         if (
            'persisted' in event &&
            typeof (event as PageTransitionEvent).persisted === 'boolean' &&
            (event as PageTransitionEvent).persisted
         ) {
            return;
         }

         sendLogout();
      };

      window.addEventListener('beforeunload', handleBeforeUnload);
      window.addEventListener('pagehide', handlePageHide);

      return () => {
         window.removeEventListener('beforeunload', handleBeforeUnload);
         window.removeEventListener('pagehide', handlePageHide);
      };
   }, [user]);

   const login = useCallback(
      async (input: LoginInput): Promise<AuthActionResult> => {
         setIsAuthenticating(true);
         setError(null);

         try {
            const nextUser = await loginRequest(input);
            setUser(nextUser);
            return { success: true };
         } catch (error) {
            const message = toErrorMessage(error);
            setError(message);
            return { success: false, error: message };
         } finally {
            setIsAuthenticating(false);
         }
      },
      []
   );

   const register = useCallback(
      async (input: RegisterInput): Promise<AuthActionResult> => {
         setIsAuthenticating(true);
         setError(null);

         try {
            const nextUser = await registerRequest(input);
            setUser(nextUser);
            return { success: true };
         } catch (error) {
            const message = toErrorMessage(error);
            setError(message);
            return { success: false, error: message };
         } finally {
            setIsAuthenticating(false);
         }
      },
      []
   );

   const logout = useCallback(async () => {
      try {
         await logoutRequest();
      } finally {
         setUser(null);
         setError(null);
      }
   }, []);

   const updateProfile = useCallback(
      async (input: UpdateProfileInput): Promise<AuthActionResult> => {
         try {
            const nextUser = await updateProfileRequest(input);
            setUser(nextUser);
            return { success: true };
         } catch (error) {
            const message = toErrorMessage(error);
            return { success: false, error: message };
         }
      },
      []
   );

   const changePassword = useCallback(
      async (input: ChangePasswordInput): Promise<AuthActionResult> => {
         try {
            const nextUser = await changePasswordRequest(input);
            setUser(nextUser);
            return { success: true };
         } catch (error) {
            const message = toErrorMessage(error);
            return { success: false, error: message };
         }
      },
      []
   );

   const resetError = useCallback(() => {
      setError(null);
   }, []);

   return {
      user,
      isLoading,
      isAuthenticating,
      error,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      resetError,
   };
}
