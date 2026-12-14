import client from '../../api/client';
import { SITE_ENDPOINTS } from '../../api/endPoints';

// Shoppers get these from the browser's or Vercel's short-lived copy (see the
// API's publicCache). { latest: true } skips both copies, for admin screens
// that must show what was just saved.
const options = ({ latest = false } = {}) => (latest ? { params: { latest: Date.now() } } : undefined);

// { heroSlides, heroMono }; heroSlides is null until an admin saves some.
export const getHomeContentAPI = async (opts) => (await client.get(SITE_ENDPOINTS.HOME, options(opts))).data;
// Who runs the shop (Admin → Shop details) and the delivery terms.
export const getShopDetailsAPI = async (opts) => (await client.get(SITE_ENDPOINTS.BUSINESS, options(opts))).data;
// Contact page: a question or a sourcing request.
export const sendContactMessageAPI = async (message) => (await client.post(SITE_ENDPOINTS.CONTACT, message)).data;
