const express = require('express');
const router = express.Router();
const { shopper } = require('../middleware/authMiddleware');
const { guestBagLimiter, discountLimiter } = require('../middleware/rateLimit');
const validate = require('../middleware/validate');
const cartController = require('../controllers/cartController');
const s = require('../validators/schemas');
const { asyncHandler } = require('../utils/httpError');

router.use(shopper, asyncHandler(cartController.loadBag));

router.get(['/', '/view'], asyncHandler(cartController.viewCart));
router.post('/add', guestBagLimiter, validate({ body: s.cartAdd }), asyncHandler(cartController.addToCart));
router.put('/update', validate({ body: s.cartUpdate }), asyncHandler(cartController.updateCartItem));
router.delete('/delete', validate({ body: s.cartRemove }), asyncHandler(cartController.deleteCartItem));
// Same as /delete without a request body: DELETE /api/cart/items/:productId?size=M
router.delete(
  '/items/:productId',
  (req, res, next) => {
    req.body = { productId: req.params.productId, size: typeof req.query.size === 'string' ? req.query.size : '' };
    next();
  },
  validate({ body: s.cartRemove }),
  asyncHandler(cartController.deleteCartItem)
);
router.delete('/clear', asyncHandler(cartController.clearCart));
router.post('/discount', discountLimiter, validate({ body: s.discountCode }), asyncHandler(cartController.addDiscount));
router.delete('/discount', asyncHandler(cartController.removeDiscount));

module.exports = router;
