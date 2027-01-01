const express = require('express');
const { z } = require('zod');
const router = express.Router();
const validate = require('../middleware/validate');
const { authMiddleware, requireAdmin, shopper } = require('../middleware/authMiddleware');
const { newsletterLimiter } = require('../middleware/rateLimit');
const { loadBag } = require('../controllers/cartController');
const newsletter = require('../controllers/newsletterController');
const { objectId } = require('../validators/schemas');
const { asyncHandler } = require('../utils/httpError');

const body = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(254),
  // Which form they used, kept with the date as the record of their consent.
  source: z.enum(['footer', 'popup']).default('footer'),
});
const unsubscribeBody = z.object({ id: objectId, key: z.string().max(100) });

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});

router.post('/', newsletterLimiter, validate({ body }), shopper, asyncHandler(loadBag), asyncHandler(newsletter.subscribe));
router.post('/unsubscribe', newsletterLimiter, validate({ body: unsubscribeBody }), asyncHandler(newsletter.unsubscribe));
router.get('/', authMiddleware, requireAdmin, validate({ query: listQuery }), asyncHandler(newsletter.listSubscribers));

module.exports = router;
