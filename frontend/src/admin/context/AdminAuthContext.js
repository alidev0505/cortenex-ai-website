import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { adminApi } from "../api";

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("cortenex_admin_token"));
  const [adminUser, setAdminUser] = useState(() => {
    try {
      const saved = localStorage.getItem("cortenex_admin_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const clearLocalSession = useCallback(() => {
    localStorage.removeItem("cortenex_admin_token");
    localStorage.removeItem("cortenex_admin_user");
    setToken(null);
    setAdminUser(null);
  }, []);

  useEffect(() => {
    async function verify() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const data = await adminApi.getMe();
        if (data.admin) {
          setAdminUser(data.admin);
          localStorage.setItem("cortenex_admin_user", JSON.stringify(data.admin));
        }
      } catch (err) {
        console.warn("Session check failed, clearing token", err);
        clearLocalSession();
      } finally {
        setLoading(false);
      }
    }
    verify();
  }, [token, clearLocalSession]);

  const login = async (username, password) => {
    const res = await adminApi.login(username, password);
    const receivedToken = res.access_token;
    const user = res.admin;

    localStorage.setItem("cortenex_admin_token", receivedToken);
    localStorage.setItem("cortenex_admin_user", JSON.stringify(user));

    setToken(receivedToken);
    setAdminUser(user);
    return user;
  };

  const logout = async () => {
    await adminApi.logoutServer();
    clearLocalSession();
  };

  const value = {
    token,
    adminUser,
    isAuthenticated: Boolean(token),
    loading,
    login,
    logout,
    clearLocalSession,
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  }
  return context;
}
