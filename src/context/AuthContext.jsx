"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // On first load, ask the server who is logged in (reads the HTTP-only cookie).
  // This keeps the user logged in after a page reload.
  useEffect(() => {
    apiRequest("/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  // Email + password login. The server sets the token cookie.
  const login = async (email, password) => {
    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      setUser(data.user);
      return { success: true, user: data.user };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Register does NOT log the user in (they go to the login page after)
  const register = async ({ name, email, photoURL, password }) => {
    try {
      await apiRequest("/auth/register", {
        method: "POST",
        body: { name, email, photoURL, password },
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Step 1 of Google login: Better Auth sends the browser to Google.
  // After Google, the browser comes back to /login?google=success
  const googleLogin = async (redirectPath = "/") => {
    try {
      const callbackURL = `/login?google=success&redirect=${encodeURIComponent(redirectPath)}`;
      const data = await apiRequest("/ba/sign-in/social", {
        method: "POST",
        body: {
          provider: "google",
          callbackURL: callbackURL,
          errorCallbackURL: "/login?google=error",
        },
      });

      window.location.href = data.url;
      return { success: true };
    } catch {
      return { success: false, error: "Google login is not available right now" };
    }
  };

  // Step 2 of Google login: get our own JWT cookie from the server
  const finishGoogleLogin = async () => {
    try {
      const data = await apiRequest("/auth/google", { method: "POST" });
      setUser(data.user);
      return { success: true, user: data.user };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Logout: remove the user now, then ask the server to clear the cookie
  const logout = async () => {
    setUser(null);
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // the user is already logged out on this screen
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        googleLogin,
        finishGoogleLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
