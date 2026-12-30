// Public files for Google, built from the live catalogue:
//   /sitemap.xml                       every shop page (Google Search)
//   /api/feeds/google-shopping.xml     product feed for Google Merchant Center
// Vercel's CDN keeps a copy for an hour so Google's visits cost almost nothing.
const express = require('express');
const Product = require('../models/productModel');
const { asyncHandler } = require('../utils/httpError');
const { getConfig } = require('../config/env');
const { getShopDetails, deliveryTerms } = require('../services/shopDetails');
const { buildSitemap, buildShoppingFeed } = require('../services/seoFeeds');

const HOUR = 3600;
const sendXml = (res, xml) => {
  res.set('Content-Type', 'application/xml; charset=utf-8');
  res.set('Cache-Control', `public, max-age=0, s-maxage=${HOUR}, stale-while-revalidate=${HOUR * 6}`);
  res.send(xml);
};

const siteUrl = () => new URL(getConfig().APP_URL).origin;

const sitemap = asyncHandler(async (req, res) => {
  const products = await Product.find({ isActive: true }).select('_id department category subcategory updatedAt').sort({ createdAt: -1 }).lean();
  sendXml(res, buildSitemap(products, siteUrl()));
});

const shoppingFeed = asyncHandler(async (req, res) => {
  const [products, shop] = await Promise.all([
    Product.find({ isActive: true })
      .select('name description price priceOnRequest stock department category subcategory imageUrl images brand color sizes')
      .sort({ createdAt: -1 })
      .lean(),
    getShopDetails(),
  ]);
  const terms = deliveryTerms();
  const { xml } = buildShoppingFeed(products, {
    siteUrl: siteUrl(),
    shopName: shop?.name || 'Get It Sourced',
    shipping: { standard: terms.standard, freeFrom: terms.freeOver ?? Infinity },
  });
  sendXml(res, xml);
});

const router = express.Router();
router.get('/sitemap.xml', sitemap);
router.get('/api/sitemap.xml', sitemap);
router.get('/api/feeds/google-shopping.xml', shoppingFeed);

module.exports = router;
