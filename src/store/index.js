import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authAPI } from "../services/api";

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      setTokens: (access, refresh, userFromResponse) => {
        localStorage.setItem("access_token", access);
        if (refresh) localStorage.setItem("refresh_token", refresh);
        if (userFromResponse) {
          set({ accessToken: access, refreshToken: refresh, isAuthenticated: true, user: userFromResponse });
        } else {
          set({ accessToken: access, refreshToken: refresh, isAuthenticated: true });
          authAPI.getProfile()
            .then(u => set({ user: u }))
            .catch(() => {});
        }
      },

      setUser: (user) => set({ user }),

      logout: async () => {
        try {
          const ref = get().refreshToken;
          if (ref) await authAPI.logout({ refresh: ref });
        } catch {}
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
      },

      isAdmin: () => {
        const u = get().user;
        return u?.is_staff === true || u?.role === "admin";
      },

      isSeller: () => get().user?.role === "seller",
    }),
    {
      name: "luxe-auth",
      partialize: (s) => ({
        user: s.user,
        accessToken: s.accessToken,
        refreshToken: s.refreshToken,
        isAuthenticated: s.isAuthenticated,
      }),
    }
  )
);

export const useCartStore = create(
  persist(
    (set) => ({
      items: [],
      count: 0,
      total: 0,
      setCart: (cart) => set({
        items: cart.items || [],
        count: cart.total_items || cart.items?.length || 0,
        total: cart.total || 0,
      }),
      clearCart: () => set({ items: [], count: 0, total: 0 }),
      setCount: (count) => set({ count }),
    }),
    { name: "luxe-cart" }
  )
);

export const useUIStore = create((set) => ({
  toast: null,
  toasts: [],
  showToast: (message, type = "success") => {
    const id = Date.now();
    const newToast = { message, type, id };
    set((s) => ({ toast: newToast, toasts: [...s.toasts, newToast] }));
    setTimeout(() => set((s) => ({
      toast: null,
      toasts: s.toasts.filter((t) => t.id !== id),
    })), 3500);
  },
}));
