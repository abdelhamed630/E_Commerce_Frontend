import axios from "axios";

const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const api = axios.create({ baseURL: BASE, timeout: 15000 });

/* ── Request interceptor: attach token ── */
api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("access_token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

/* ── Response interceptor: auto-refresh ── */
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const orig = err.config;
    if (err.response?.status === 401 && !orig._retry) {
      orig._retry = true;
      try {
        const refresh = localStorage.getItem("refresh_token");
        if (!refresh) throw new Error("no refresh token");
        const { data } = await axios.post(`${BASE}/accounts/token/refresh/`, { refresh });
        localStorage.setItem("access_token", data.access);
        orig.headers.Authorization = `Bearer ${data.access}`;
        return api(orig);
      } catch {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        window.dispatchEvent(new CustomEvent("auth:logout"));
      }
    }
    return Promise.reject(err);
  }
);

/* ── Auth ── */
export const authAPI = {
  register:     (d) => api.post("/accounts/register/", d).then(r => r.data),
  login:        (d) => api.post("/accounts/login/", d).then(r => r.data),
  logout:       (d) => api.post("/accounts/logout/", d).then(r => r.data),
  verifyOTP:    (d) => api.post("/accounts/verify-otp/", d).then(r => r.data),
  resendOTP:    (d) => api.post("/accounts/resend-otp/", d).then(r => r.data),
  forgotPw:     (d) => api.post("/accounts/forgot-password/", d).then(r => r.data),
  resetPw:      (d) => api.post("/accounts/reset-password/", d).then(r => r.data),
  refreshToken: (d) => api.post("/accounts/token/refresh/", d).then(r => r.data),
  googleLogin:  (d) => api.post("/accounts/google/", d).then(r => r.data),
  getProfile:   ()  => api.get("/accounts/profile/").then(r => r.data),
  updateProfile:(d) => api.patch("/accounts/profile/", d).then(r => r.data),
  changePw:     (d) => api.post("/accounts/change-password/", d).then(r => r.data),
  sellerRequest:(d) => api.post("/accounts/seller-request/", d).then(r => r.data),
  getSellerReq: ()  => api.get("/accounts/seller-request/").then(r => r.data),
};

/* ── Addresses ── */
export const addressAPI = {
  list:         ()    => api.get("/accounts/addresses/").then(r => r.data),
  create:       (d)   => api.post("/accounts/addresses/", d).then(r => r.data),
  update:       (i,d) => api.patch(`/accounts/addresses/${i}/`, d).then(r => r.data),
  remove:       (i)   => api.delete(`/accounts/addresses/${i}/`).then(r => r.data),
};

/* ── Products ── */
export const productsAPI = {
  list:         (p)   => api.get("/products/", { params: p }).then(r => r.data),
  featured:     ()    => api.get("/products/featured/").then(r => r.data),
  bestSellers:  ()    => api.get("/products/best-sellers/").then(r => r.data),
  onSale:       ()    => api.get("/products/on-sale/").then(r => r.data),
  categories:   ()    => api.get("/products/categories/").then(r => r.data),
  detail:       (s)   => api.get(`/products/${s}/`).then(r => r.data),
  searchSuggestions: (q) => api.get("/products/search/suggestions/", { params: { q } }).then(r => r.data),

  // Seller product management
  myProducts:   ()    => api.get("/products/my-products/").then(r => r.data),
  create:       (d)   => {
    const fd = d instanceof FormData ? d : (() => { const f = new FormData(); Object.entries(d).forEach(([k,v]) => { if (v !== undefined && v !== null && v !== "") f.append(k, v); }); return f; })();
    return api.post("/products/my-products/", fd, { headers: { "Content-Type": "multipart/form-data" } }).then(r => r.data);
  },
  update:       (s,d) => {
    const fd = d instanceof FormData ? d : (() => { const f = new FormData(); Object.entries(d).forEach(([k,v]) => { if (v !== undefined && v !== null && v !== "") f.append(k, v); }); return f; })();
    return api.patch(`/products/my-products/${s}/`, fd, { headers: { "Content-Type": "multipart/form-data" } }).then(r => r.data);
  },
  remove:       (s)   => api.delete(`/products/my-products/${s}/`).then(r => r.data),
};

/* ── Cart ── */
export const cartAPI = {
  get:          ()    => api.get("/cart/").then(r => r.data),
  clear:        ()    => api.delete("/cart/").then(r => r.data),
  summary:      ()    => api.get("/cart/summary/").then(r => r.data),
  add:          (d)   => api.post("/cart/add/", d).then(r => r.data),
  update:       (i,d) => api.patch(`/cart/items/${i}/`, d).then(r => r.data),
  remove:       (i)   => api.delete(`/cart/items/${i}/remove/`).then(r => r.data),
  saveForLater: (i)   => api.post(`/cart/items/${i}/save/`).then(r => r.data),
  moveToCart:   (i)   => api.post(`/cart/items/${i}/move-to-cart/`).then(r => r.data),
  applyCoupon:  (d)   => api.post("/cart/coupon/", d).then(r => r.data),
  removeCoupon: ()    => api.delete("/cart/coupon/").then(r => r.data),
};

/* ── Orders ── */
export const ordersAPI = {
  // Buyer
  place:           (d)   => api.post("/orders/place/", d).then(r => r.data),
  list:            ()    => api.get("/orders/").then(r => r.data),
  detail:          (n)   => api.get(`/orders/${n}/`).then(r => r.data),
  cancel:          (n)   => api.delete(`/orders/${n}/`).then(r => r.data),
  invoice:         (n)   => api.get(`/orders/${n}/invoice/`, { responseType: "blob" }).then(r => r.data),

  // Seller
  sellerOrders:    ()    => api.get("/orders/seller/orders/").then(r => r.data),
  sellerDashboard: ()    => api.get("/orders/seller/dashboard/").then(r => r.data),
  updateItem:      (i,d) => api.patch(`/orders/seller/items/${i}/update/`, d).then(r => r.data),
  sellerInvoice:   (i)   => api.get(`/orders/seller/items/${i}/invoice/`, { responseType: "blob" }).then(r => r.data),

  // Admin
  adminList:       (p)   => api.get("/orders/admin/", { params: p }).then(r => r.data),
};

/* ── Reviews ── */
export const reviewsAPI = {
  // List reviews for a product / create new review
  list:            (slug) => api.get(`/reviews/products/${slug}/`).then(r => r.data),
  create:          (slug, d) => api.post(`/reviews/products/${slug}/`, d).then(r => r.data),

  // Single review actions
  update:          (pk, d) => api.patch(`/reviews/${pk}/`, d).then(r => r.data),
  remove:          (pk)    => api.delete(`/reviews/${pk}/`).then(r => r.data),

  // Seller reply to a review
  reply:           (pk, d) => api.post(`/reviews/${pk}/reply/`, d).then(r => r.data),

  // Mark a review as helpful
  markHelpful:     (pk)    => api.post(`/reviews/${pk}/helpful/`).then(r => r.data),
};

/* ── Wishlist ── */
export const wishlistAPI = {
  list:            ()     => api.get("/wishlist/").then(r => r.data),
  toggle:          (slug) => api.post(`/wishlist/${slug}/`).then(r => r.data),
  remove:          (slug) => api.delete(`/wishlist/${slug}/`).then(r => r.data),
  check:           (slug) => api.get(`/wishlist/check/${slug}/`).then(r => r.data),
};

/* ── Notifications ── */
export const notificationsAPI = {
  list:            ()   => api.get("/notifications/").then(r => r.data),
  markAllRead:     ()   => api.post("/notifications/mark-read/").then(r => r.data),
  detail:          (pk) => api.get(`/notifications/${pk}/`).then(r => r.data),
  markRead:        (pk) => api.patch(`/notifications/${pk}/`, { is_read: true }).then(r => r.data),
  remove:          (pk) => api.delete(`/notifications/${pk}/`).then(r => r.data),
};

/* ── Chat ── */
export const chatAPI = {
  list:            ()    => api.get("/chat/").then(r => r.data),
  start:           (d)   => api.post("/chat/start/", d).then(r => r.data),
  messages:        (i)   => api.get(`/chat/${i}/`).then(r => r.data),
  send:            (i,d) => api.post(`/chat/${i}/send/`, d).then(r => r.data),
};

/* ── Admin ── */
export const adminAPI = {
  // Users
  users:               (p)   => api.get("/accounts/admin/users/", { params: p }).then(r => r.data),
  userDetail:          (pk)  => api.get(`/accounts/admin/users/${pk}/`).then(r => r.data),
  updateUser:          (pk,d) => api.patch(`/accounts/admin/users/${pk}/`, d).then(r => r.data),

  // Seller requests
  sellerRequests:      (p)   => api.get("/accounts/admin/seller-requests/", { params: p }).then(r => r.data),
  sellerRequestDetail: (pk)  => api.get(`/accounts/admin/seller-requests/${pk}/`).then(r => r.data),
  reviewSellerRequest: (pk,d) => api.patch(`/accounts/admin/seller-requests/${pk}/`, d).then(r => r.data),

  // Orders
  orders:              (p)   => api.get("/orders/admin/", { params: p }).then(r => r.data),
};

export default api;
