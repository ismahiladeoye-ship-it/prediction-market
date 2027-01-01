// Relative by default so the browser talks to the same origin (CRA dev proxy
// or the nginx reverse proxy in production) and cookies stay first-party.
export const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

export const AUTH_ENDPOINTS = {
  SIGN_IN: `${API_BASE_URL}/auth/login`,
  SIGN_UP: `${API_BASE_URL}/auth/register`,
  LOGOUT: `${API_BASE_URL}/auth/logout`,
  REFRESH: `${API_BASE_URL}/auth/refresh-token`,
  ME: `${API_BASE_URL}/auth/me`,
  GOOGLE: `${API_BASE_URL}/auth/google`,
  FORGOT_PASSWORD: `${API_BASE_URL}/auth/forgot-password`,
  RESET_PASSWORD: `${API_BASE_URL}/auth/reset-password`,
  VERIFY_EMAIL: `${API_BASE_URL}/auth/verify-email`,
  RESEND_VERIFICATION: `${API_BASE_URL}/auth/resend-verification`,
  MFA: `${API_BASE_URL}/auth/mfa`,
  MFA_SETUP: `${API_BASE_URL}/auth/mfa/setup`,
  MFA_ENABLE: `${API_BASE_URL}/auth/mfa/enable`,
  MFA_VERIFY: `${API_BASE_URL}/auth/mfa/verify`,
};

export const PRODUCT_ENDPOINTS = {
  ADD_PRODUCT: `${API_BASE_URL}/product/add`,
  LIST_PRODUCTS: `${API_BASE_URL}/product/list`,
  CATEGORIES: `${API_BASE_URL}/product/categories`,
  HIGHLIGHTS: `${API_BASE_URL}/product/highlights`,
  GET_PRODUCT_BY_ID: (productId) => `${API_BASE_URL}/product/${productId}`,
  UPDATE_PRODUCT: (productId) => `${API_BASE_URL}/product/update/${productId}`,
  DELETE_PRODUCT: (productId) => `${API_BASE_URL}/product/delete/${productId}`,
};

export const CART_ENDPOINTS = {
  ADD_TO_CART: `${API_BASE_URL}/cart/add`,
  VIEW_CART: `${API_BASE_URL}/cart/view`,
  UPDATE_CART_ITEM: `${API_BASE_URL}/cart/update`,
  DELETE_CART_ITEM: `${API_BASE_URL}/cart/delete`,
  CLEAR_CART: `${API_BASE_URL}/cart/clear`,
  DISCOUNT: `${API_BASE_URL}/cart/discount`,
};

export const NEWSLETTER_ENDPOINTS = {
  SUBSCRIBE: `${API_BASE_URL}/newsletter`,
  UNSUBSCRIBE: `${API_BASE_URL}/newsletter/unsubscribe`,
  // Admins only.
  LIST: `${API_BASE_URL}/newsletter`,
};

export const WISHLIST_ENDPOINTS = {
  LIST: `${API_BASE_URL}/wishlist`,
  MERGE: `${API_BASE_URL}/wishlist/merge`,
  GUEST: `${API_BASE_URL}/wishlist/guest`,
  ITEM: (productId) => `${API_BASE_URL}/wishlist/${productId}`,
};

export const ORDER_ENDPOINTS = {
  ORDERS: `${API_BASE_URL}/orders`,
  ORDER: (orderId) => `${API_BASE_URL}/orders/${orderId}`,
  CANCEL: (orderId) => `${API_BASE_URL}/orders/${orderId}/cancel`,
  PAY: (orderId) => `${API_BASE_URL}/orders/${orderId}/pay`,
  MOCK_COMPLETE: (orderId) => `${API_BASE_URL}/payments/mock/${orderId}/complete`,
};

export const ADMIN_ENDPOINTS = {
  STATS: `${API_BASE_URL}/admin/stats`,
  PRODUCTS: `${API_BASE_URL}/admin/products`,
  PRODUCT: (productId) => `${API_BASE_URL}/admin/products/${productId}`,
  STOCK: (productId) => `${API_BASE_URL}/admin/products/${productId}/stock`,
  IMPORT: `${API_BASE_URL}/admin/products/import`,
  UPLOADS: `${API_BASE_URL}/admin/uploads`,
  ORDERS: `${API_BASE_URL}/admin/orders`,
  ORDER: (orderId) => `${API_BASE_URL}/admin/orders/${orderId}`,
  ORDER_STATUS: (orderId) => `${API_BASE_URL}/admin/orders/${orderId}/status`,
  ORDER_BOOK: `${API_BASE_URL}/admin/order-book`,
  HOME: `${API_BASE_URL}/admin/home`,
  BUSINESS: `${API_BASE_URL}/admin/business`,
  MESSAGES: `${API_BASE_URL}/admin/messages`,
  MESSAGE: (messageId) => `${API_BASE_URL}/admin/messages/${messageId}`,
  MESSAGE_REPLIES: (messageId) => `${API_BASE_URL}/admin/messages/${messageId}/replies`,
  OFFER: `${API_BASE_URL}/admin/offer`,
};

export const SITE_ENDPOINTS = {
  HOME: `${API_BASE_URL}/site/home`,
  BUSINESS: `${API_BASE_URL}/site/business`,
  CONTACT: `${API_BASE_URL}/contact`,
};

export const AUTH_STATUS = {
  AUTH_STATUS: `${API_BASE_URL}/auth/status`,
};
