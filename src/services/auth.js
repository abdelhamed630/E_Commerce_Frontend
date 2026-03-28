// Compatibility shim — re-exports from api.js so any file importing from "services/auth" still works
export { authAPI as authService } from "./api";
export { productsAPI as productService } from "./api";
export { cartAPI as cartService } from "./api";
export { ordersAPI as orderService } from "./api";
export { chatAPI as chatService } from "./api";
export { addressAPI } from "./api";
export { default } from "./api";
