import client from '../../api/client';
import { NEWSLETTER_ENDPOINTS } from '../../api/endPoints';

// `source` is the form used: 'footer' or 'popup'. Returns { message, discount }:
// the new code ({ code, percent, maxOff, expiresAt, emailed }), or null when there
// is no offer on.
export const subscribeAPI = async ({ email, source }) => (await client.post(NEWSLETTER_ENDPOINTS.SUBSCRIBE, { email, source })).data;
// `id` and `key` come from the link in the email.
export const unsubscribeAPI = async ({ id, key }) => (await client.post(NEWSLETTER_ENDPOINTS.UNSUBSCRIBE, { id, key })).data;
