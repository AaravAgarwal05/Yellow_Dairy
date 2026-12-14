import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authApi } from "../services/endpoints";
import type { User, UserRole } from "../types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  loginWithToken: (token: string, user: User) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
  getDashboardPath: (role?: UserRole) => string;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("yd_token"));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem("yd_user");
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(localStorage.getItem("yd_token")));

  const logout = useCallback(() => {
    localStorage.removeItem("yd_token");
    localStorage.removeItem("yd_user");
    setToken(null);
    setUser(null);
  }, []);

  const loginWithToken = useCallback((newToken: string, newUser: User) => {
    localStorage.setItem("yd_token", newToken);
    localStorage.setItem("yd_user", JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem("yd_token");
    if (!storedToken) {
      setIsLoading(false);
      return;
    }
    try {
      const me = await authApi.me();
      setUser(me);
      localStorage.setItem("yd_user", JSON.stringify(me));
    } catch {
      logout();
    } finally {
      setIsLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener("yd:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("yd:unauthorized", handleUnauthorized);
  }, [logout]);

  const getDashboardPath = useCallback(
    (role?: UserRole) => {
      const activeRole = role ?? user?.role;
      if (activeRole === "ADMIN" || activeRole === "SUPER_ADMIN") return "/admin";
      if (activeRole === "PROVIDER") return "/provider/dashboard";
      return "/dashboard";
    },
    [user?.role]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        loginWithToken,
        logout,
        refreshUser,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
