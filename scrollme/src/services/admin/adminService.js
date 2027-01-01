import client from '../../api/client';
import { ADMIN_ENDPOINTS, NEWSLETTER_ENDPOINTS } from '../../api/endPoints';
import { shrinkPhoto } from '../../utils/shrinkPhoto';

const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));

export const getStatsAPI = async () => (await client.get(ADMIN_ENDPOINTS.STATS)).data;
export const listAdminProductsAPI = async (params) => (await client.get(ADMIN_ENDPOINTS.PRODUCTS, { params: clean(params) })).data;
export const createProductAPI = async (data) => (await client.post(ADMIN_ENDPOINTS.PRODUCTS, data)).data.product;
export const updateProductAPI = async (productId, data) => (await client.patch(ADMIN_ENDPOINTS.PRODUCT(productId), data)).data.product;
export const deactivateProductAPI = async (productId) => (await client.delete(ADMIN_ENDPOINTS.PRODUCT(productId))).data.product;
export const adjustStockAPI = async (productId, delta) => (await client.post(ADMIN_ENDPOINTS.STOCK(productId), { delta })).data.product;
// One photo per request; the API returns { url, width, height }. The explicit
// multipart type stops the client's JSON default from serialising the form.
export const uploadPhotoAPI = async (file) => {
  const form = new FormData();
  form.append('image', await shrinkPhoto(file));
  try {
    return (await client.post(ADMIN_ENDPOINTS.UPLOADS, form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 })).data;
  } catch (err) {
    if (err.response?.status === 413) throw new Error(`${file.name} is too large to upload. Try a smaller photo or a screenshot of it.`);
    throw err;
  }
};

// Spreadsheet check/import. Row problems come back as a 400 with the same
// shape as a success, so the preview can list them.
export const importProductsAPI = async ({ csv, dryRun, photos }) => {
  try {
    return (await client.post(ADMIN_ENDPOINTS.IMPORT, { csv, dryRun, photos }, { timeout: 120000 })).data;
  } catch (err) {
    if (err.response?.status === 400 && Array.isArray(err.response.data?.rows)) return err.response.data;
    throw err;
  }
};

export const listAdminOrdersAPI = async (params) => (await client.get(ADMIN_ENDPOINTS.ORDERS, { params: clean(params) })).data;
export const getAdminOrderAPI = async (orderId) => (await client.get(ADMIN_ENDPOINTS.ORDER(orderId))).data;
export const updateOrderStatusAPI = async (orderId, body) => (await client.patch(ADMIN_ENDPOINTS.ORDER_STATUS(orderId), body)).data;
// Home page cover images: the whole list in display order, or back to the starter ones.
export const saveHomeContentAPI = async (content) => (await client.put(ADMIN_ENDPOINTS.HOME, content)).data;
export const resetHomeContentAPI = async () => (await client.delete(ADMIN_ENDPOINTS.HOME)).data;
export const saveShopDetailsAPI = async (details) => (await client.put(ADMIN_ENDPOINTS.BUSINESS, details)).data;
export const listMessagesAPI = async (params) => (await client.get(ADMIN_ENDPOINTS.MESSAGES, { params: clean(params) })).data;
export const updateMessageAPI = async (messageId, status) => (await client.patch(ADMIN_ENDPOINTS.MESSAGE(messageId), { status })).data;
// Emails the answer to the customer; the server replies once it has gone.
export const replyToMessageAPI = async (messageId, text) =>
  (await client.post(ADMIN_ENDPOINTS.MESSAGE_REPLIES(messageId), { text }, { timeout: 60000 })).data;
// Money off for joining the mailing list: { offer, used: { orders, off } }.
export const getOfferAPI = async () => (await client.get(ADMIN_ENDPOINTS.OFFER)).data;
export const saveOfferAPI = async (offer) => (await client.put(ADMIN_ENDPOINTS.OFFER, offer)).data;
// The people on the list, newest first, up to 500 at a time.
export const listSubscribersAPI = async (params) => (await client.get(NEWSLETTER_ENDPOINTS.LIST, { params: clean(params) })).data;
// month: "YYYY-MM" (UK time).
export const getOrderBookAPI = async (month) => (await client.get(ADMIN_ENDPOINTS.ORDER_BOOK, { params: clean({ month }) })).data;
