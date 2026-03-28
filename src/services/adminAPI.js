import api from "./api";

export const adminAPI = {
  // Dashboard
  stats:            ()    => api.get("/accounts/admin/stats/").then(r => r.data),

  // Users
  users:            (p)   => api.get("/accounts/admin/users/", { params: p }).then(r => r.data),
  userDetail:       (id)  => api.get(`/accounts/admin/users/${id}/`).then(r => r.data),
  updateUser:      (id,d) => api.patch(`/accounts/admin/users/${id}/`, d).then(r => r.data),
  deleteUser:       (id)  => api.delete(`/accounts/admin/users/${id}/`).then(r => r.data),

  // Seller Requests
  sellerRequests:   (p)   => api.get("/accounts/admin/seller-requests/", { params: p }).then(r => r.data),
  reviewSellerReq: (id,d) => api.patch(`/accounts/admin/seller-requests/${id}/`, d).then(r => r.data),

  // Products
  products:         (p)   => api.get("/products/admin/", { params: p }).then(r => r.data),
  toggleProduct:   (id,d) => api.patch(`/products/admin/${id}/`, d).then(r => r.data),

  // Orders
  orders:           (p)   => api.get("/orders/admin/", { params: p }).then(r => r.data),

  // Categories
  categories:       ()    => api.get("/products/categories/").then(r => r.data),
  createCategory:   (d)   => api.post("/products/categories/", d).then(r => r.data),
  updateCategory:  (id,d) => api.patch(`/products/categories/${id}/`, d).then(r => r.data),
  deleteCategory:   (id)  => api.delete(`/products/categories/${id}/`).then(r => r.data),
};

export const wishlistAPI = {
  list:   ()    => api.get("/wishlist/").then(r => r.data),
  toggle: (slug)=> api.post(`/wishlist/${slug}/`).then(r => r.data),
  check:  (slug)=> api.get(`/wishlist/check/${slug}/`).then(r => r.data),
};

export const reviewsAPI = {
  list:    (slug) => api.get(`/reviews/products/${slug}/`).then(r => r.data),
  create:  (slug, d) => api.post(`/reviews/products/${slug}/`, d).then(r => r.data),
  update:  (id, d) => api.patch(`/reviews/${id}/`, d).then(r => r.data),
  delete:  (id)  => api.delete(`/reviews/${id}/`).then(r => r.data),
  helpful: (id)  => api.post(`/reviews/${id}/helpful/`).then(r => r.data),
};

export const notificationsAPI = {
  list:        ()   => api.get("/notifications/").then(r => r.data),
  markAllRead: ()   => api.post("/notifications/mark-read/").then(r => r.data),
  markRead:    (pk) => api.patch(`/notifications/${pk}/`, { is_read: true }).then(r => r.data),
  remove:      (pk) => api.delete(`/notifications/${pk}/`).then(r => r.data),
};
