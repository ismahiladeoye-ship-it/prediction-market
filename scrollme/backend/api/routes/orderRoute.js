const express = require('express');
const router = express.Router();
const { authMiddleware, shopper } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const orders = require('../controllers/orderController');
const s = require('../validators/schemas');
const { checkoutLimiter, guestCheckoutLimiter } = require('../middleware/rateLimit');
const { asyncHandler } = require('../utils/httpError');

const idParams = validate({ params: s.idParam('orderId') });

router.get('/', authMiddleware, validate({ query: s.pageQuery }), asyncHandler(orders.listMyOrders));
router.get('/:orderId/open', idParams, asyncHandler(orders.openGuestOrder));

// With or without an account (see services/guests.js for who may open an order).
router.use(shopper);
router.post('/', checkoutLimiter, guestCheckoutLimiter, validate({ body: s.checkout }), asyncHandler(orders.checkout));
router.get('/:orderId', idParams, asyncHandler(orders.getOrder));
router.post('/:orderId/cancel', idParams, asyncHandler(orders.cancelOrder));
router.post('/:orderId/pay', checkoutLimiter, idParams, validate({ body: s.resumePayment }), asyncHandler(orders.resumePayment));

module.exports = router;
