const mongoose = require('mongoose');
const { z } = require('zod');
const { DEPARTMENT_SLUGS, PRODUCT_DEPARTMENTS, SECTION_SLUGS, placementProblem } = require('../config/taxonomy');

// A missing value reads "Required" rather than zod 4's type error (applies to every schema).
z.config({ customError: (issue) => (issue.code === 'invalid_type' && issue.input === undefined ? 'Required' : undefined) });

const objectId = z.string().refine((v) => mongoose.isValidObjectId(v) && /^[a-f\d]{24}$/i.test(v), 'Invalid id');

// bcrypt only uses the first 72 bytes, so longer passwords are rejected rather than silently truncated.
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'Password is too long (maximum 72 bytes)')
  .refine((v) => /[A-Z]/.test(v), 'Password must contain at least one uppercase letter')
  .refine((v) => /[a-z]/.test(v), 'Password must contain at least one lowercase letter')
  .refine((v) => /[0-9]/.test(v), 'Password must contain at least one number')
  .refine((v) => /[^A-Za-z0-9]/.test(v), 'Password must contain at least one special character (e.g. ! @ # $ % ^ & *)');

const name = (label) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters long`)
    .max(50, `${label} is too long`)
    .regex(/^[\p{L}][\p{L}' -]*$/u, `${label} may contain only letters, spaces, apostrophes and hyphens`);

const register = z.object({
  firstName: name('First name'),
  lastName: name('Last name'),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters long')
    .max(30, 'Username is too long')
    .regex(/^[a-z0-9._-]+$/, 'Username may contain only letters, numbers, dots, underscores and hyphens'),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(254),
  password,
  confirmPassword: z.string().optional(),
});

const login = z.object({
  // The original UI signs in with a username; an email address is accepted too.
  username: z.string().trim().toLowerCase().min(1, 'Username is required').max(254),
  password: z.string().min(1, 'Password is required').max(200),
});

const forgotPassword = z.object({ email: z.string().trim().toLowerCase().email('Please enter a valid email address') });
const sixDigitCode = z
  .string()
  .transform((v) => v.replace(/\s+/g, ''))
  .refine((v) => /^\d{6}$/.test(v), 'Enter the 6-digit code from the email');
const resetPassword = z.object({ email: z.string().trim().toLowerCase().email('Please enter a valid email address'), code: sixDigitCode, password });
const emailCode = z.object({ code: sixDigitCode });
const googleLogin = z.object({ idToken: z.string().min(20).max(5000) });
// A 6-digit authenticator code or a recovery code; spaces are ignored.
const mfaCode = z.object({
  code: z
    .string()
    .max(40)
    .transform((v) => v.replace(/\s+/g, ''))
    .refine((v) => v.length >= 6, 'Enter the code from your authenticator app'),
});

const sortValues = ['newest', 'price_asc', 'price_desc', 'rating', 'name'];
const productListQuery = z.object({
  // Deep pages make the database skip huge numbers of documents; nobody browses past this.
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  q: z.string().trim().max(100).optional(),
  department: z.enum(DEPARTMENT_SLUGS, { message: 'Unknown department' }).optional(),
  // A Men's or Women's menu section (T-shirts, Shorts, ...): see config/taxonomy.js.
  section: z.enum(SECTION_SLUGS, { message: 'Unknown section' }).optional(),
  category: z
    .string()
    .trim()
    .toLowerCase()
    .max(60)
    .regex(/^[a-z0-9-]*$/, 'Invalid category')
    .optional(),
  subcategory: z
    .string()
    .trim()
    .toLowerCase()
    .max(60)
    .regex(/^[a-z0-9-]*$/, 'Invalid subcategory')
    .optional(),
  brand: z.string().trim().max(60).optional(),
  // Several brands at once, comma-separated (brand sections such as Women >
  // Activewear brands).
  brands: z.string().trim().max(600).optional(),
  // One owner tag, e.g. "premium" for the Premium page.
  tag: z
    .string()
    .trim()
    .toLowerCase()
    .max(40)
    .regex(/^[a-z0-9-]*$/, 'Invalid tag')
    .optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  inStock: z.enum(['true', 'false']).optional(),
  sort: z.enum(sortValues).default('newest'),
});

// At most 5 of one item per order. Kept below the usual stock (10), so trying
// bigger quantities in the bag does not reveal how many are left.
const MAX_PER_ITEM = 5;
const quantity = z.coerce
  .number()
  .int('Quantity must be a whole number')
  .min(1, 'Quantity must be at least 1')
  .max(MAX_PER_ITEM, `You can buy at most ${MAX_PER_ITEM} of one item`);
const size = z.string().trim().max(20).default('');

const cartAdd = z.object({ productId: objectId, quantity: quantity.default(1), size });
const cartUpdate = z.object({ productId: objectId, quantity, size });
const cartRemove = z.object({ productId: objectId, size });
// Typed by hand, so spaces and small letters are fine.
const discountCode = z.object({
  code: z
    .string()
    .max(60, 'That code is too long')
    .transform((v) => v.replace(/\s+/g, '').toUpperCase())
    .refine((v) => v.length > 0, 'Enter your code'),
});

const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i;

const address = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(100),
    line1: z.string().trim().min(3, 'Address line 1 is required').max(200),
    line2: z.string().trim().max(200).optional().default(''),
    city: z.string().trim().min(2, 'City is required').max(100),
    state: z.string().trim().max(100).optional().default(''),
    postalCode: z
      .string()
      .trim()
      .min(3, 'Postal code is required')
      .max(12)
      .regex(/^[A-Za-z0-9 -]+$/, 'Postal code is invalid'),
    country: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{2}$/, 'Country must be a 2-letter code, e.g. US'),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9 ()-]{7,20}$/, 'Phone number is invalid'),
  })
  // UK postcodes are checked properly and stored in capitals with single spaces.
  .transform((a) => (a.country === 'GB' ? { ...a, postalCode: a.postalCode.toUpperCase().replace(/\s+/g, ' ') } : a))
  .superRefine((a, ctx) => {
    if (a.country === 'GB' && !UK_POSTCODE.test(a.postalCode)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['postalCode'], message: 'Enter a valid UK postcode' });
    }
  });

const paymentMethod = z.enum(['apple_pay', 'google_pay', 'card', 'paypal', 'klarna'], { message: 'Choose a payment method' });

const checkout = z.object({
  // Needed from shoppers without an account; accounts use their own address.
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254, 'That email address is too long').optional(),
  shippingAddress: address,
  deliveryMethod: z.enum(['standard', 'express']).default('standard'),
  paymentMethod: paymentMethod.default('card'),
});

const resumePayment = z.object({ paymentMethod: paymentMethod.optional() });

// A product photo: an uploaded file (/api/uploads/…) or an http(s) link.
const isPhoto = (v) => /^\/api\/uploads\/[a-f0-9]{32}\.webp$/.test(v) || (/^https?:\/\//i.test(v) && URL.canParse(v));
const NOT_A_PHOTO = 'Image must be an uploaded photo or a link starting with http:// or https://';
const imageRef = z.string().trim().max(2000).refine(isPhoto, NOT_A_PHOTO);

// A page on this shop, e.g. /men/shoes-boots or /products?q=tracksuit.
// Never another site: "//host" and "/\host" are refused because browsers
// treat them as links to another site.
const internalLink = z
  .string()
  .trim()
  .max(200)
  .regex(/^\/(?![/\\])\S*$/, 'Use a page on this shop starting with /, e.g. /men/shoes-boots');

// Home page cover images (hero slides). The starter ones are files of the shop's
// own (public/hero), sent back unchanged when an admin replaces only some.
const isStarterPhoto = (v) => /^\/hero\/[\w-]+\.webp$/.test(v);
const heroSlide = z
  .object({
    // Also used inside CSS url(), so no quotes, brackets or spaces.
    image: z
      .string()
      .trim()
      .max(2000)
      .refine((v) => isStarterPhoto(v) || isPhoto(v), NOT_A_PHOTO)
      .refine((v) => !/["'()\\\s<>]/.test(v), 'That photo link contains characters that are not allowed'),
    title: z.string().trim().min(1, 'Add a heading').max(60, 'Keep the heading to 60 characters'),
    subtitle: z.string().trim().max(120, 'Keep the text to 120 characters').default(''),
    cta: z.string().trim().min(1, 'Add the button text').max(24, 'Keep the button text to 24 characters'),
    link: internalLink,
    focus: z.enum(['top', 'center', 'bottom']).default('center'),
  })
  .strict();
const homeContent = z
  .object({
    heroSlides: z.array(heroSlide).min(1, 'Add at least one cover image').max(6, 'Up to 6 cover images'),
    heroMono: z.boolean().default(true),
  })
  .strict();

const optionalText = (max, message) =>
  z
    .string()
    .trim()
    .max(max, message || `Keep it to ${max} characters`)
    .default('');
const socialLink = (hosts, example) =>
  z
    .string()
    .trim()
    .max(200)
    .refine((v) => {
      if (!v) return true;
      try {
        const url = new URL(v);
        return url.protocol === 'https:' && hosts.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));
      } catch {
        return false;
      }
    }, `Paste the full link, e.g. ${example}`)
    .default('');

// Admin → Shop details.
const businessDetails = z
  .object({
    name: z.string().trim().min(1, 'Add the shop name').max(80),
    legalName: optionalText(150),
    address: optionalText(300),
    email: z.union([z.literal(''), z.string().trim().toLowerCase().email('Enter a valid email address').max(254)]).default(''),
    phone: z
      .string()
      .trim()
      .max(30)
      .regex(/^[0-9+()\-\s]*$/, 'Use digits, spaces and + ( ) - only')
      .default(''),
    companyNumber: z
      .string()
      .trim()
      .toUpperCase()
      .max(12)
      .regex(/^[A-Z0-9]*$/, 'Letters and numbers only, e.g. 12345678')
      .default(''),
    vatNumber: z
      .string()
      .trim()
      .toUpperCase()
      .max(16)
      .regex(/^[A-Z0-9 ]*$/, 'Letters and numbers only, e.g. GB123456789')
      .default(''),
    deliveryEstimate: z.string().trim().min(1, 'Add how long delivery takes').max(60).default('3–5 working days'),
    returnPostage: z.enum(['customer', 'free']).default('customer'),
    socials: z
      .object({
        instagram: socialLink(['instagram.com'], 'https://www.instagram.com/yourshop'),
        tiktok: socialLink(['tiktok.com'], 'https://www.tiktok.com/@yourshop'),
        whatsapp: socialLink(['wa.me', 'whatsapp.com'], 'https://wa.me/447700900000'),
      })
      .strict()
      .default({}),
  })
  .strict();

// Admin → Mailing list: money off chosen products for signing up.
const mailingListOffer = z
  .object({
    on: z.boolean(),
    percent: z.coerce.number().int('Use a whole number').min(1, 'At least 1%').max(50, 'At most 50%'),
    // null = no limit
    maxOff: z.union([z.null(), z.coerce.number().min(1, 'At least £1').max(1000, 'At most £1,000')]),
    days: z.coerce.number().int('Use a whole number').min(1, 'At least 1 day').max(365, 'At most 365 days'),
    productIds: z.array(objectId).min(1, 'Choose at least one product').max(20, 'Choose at most 20 products'),
  })
  .strict();

// Contact page: a question, or a sourcing request for a specific item.
const contactMessage = z
  .object({
    // "price": a shopper asking the price of a price-on-request product.
    kind: z.enum(['general', 'sourcing', 'price']).default('general'),
    name: z.string().trim().min(1, 'Add your name').max(100),
    email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254),
    phone: z
      .string()
      .trim()
      .max(30)
      .regex(/^[0-9+()\-\s]*$/, 'Use digits, spaces and + ( ) - only')
      .default(''),
    orderNumber: z
      .string()
      .trim()
      .toUpperCase()
      .max(40)
      .regex(/^[A-Z0-9-]*$/, 'Order numbers look like GIS-…')
      .default(''),
    item: optionalText(200),
    size: optionalText(40),
    budget: optionalText(40),
    message: z.string().trim().min(10, 'Tell us a little more (at least 10 characters)').max(5000, 'Keep it to 5,000 characters'),
    // Hidden field that people never fill in; bots often do.
    website: z.string().max(200).default(''),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.kind !== 'general' && !v.item) ctx.addIssue({ code: 'custom', path: ['item'], message: 'Tell us which item you are looking for' });
  });
const messageStatus = z.object({ status: z.enum(['new', 'replied', 'closed']) }).strict();
const messageReply = z.object({ text: z.string().trim().min(1, 'Write your answer first').max(5000, 'Keep it to 5,000 characters') }).strict();
const messageListQuery = z.object({
  // One message on its own, whatever its status (the link in the owner's alert).
  id: objectId.optional(),
  status: z.enum(['new', 'replied', 'closed', 'all']).default('new'),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

const sku = z
  .string()
  .trim()
  .min(1, 'SKU is required')
  .max(64, 'SKU is too long')
  .regex(/^[A-Za-z0-9._/-]+$/, 'SKU may contain only letters, numbers, dots, dashes, slashes and underscores');

const productFields = {
  sku: sku.optional(),
  name: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).optional(),
  price: z.coerce.number().min(0).max(1000000),
  discounted_price: z.coerce.number().min(0).max(1000000).optional(),
  // Usual price at major UK retailers; empty clears it.
  retailPrice: z.preprocess((v) => (v === '' ? null : v), z.union([z.null(), z.coerce.number().min(0).max(1000000)])).optional(),
  priceOnRequest: z.boolean().optional(),
  department: z.enum(PRODUCT_DEPARTMENTS, { message: 'Department must be men, women, unisex or electronics' }),
  category: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Category must be a slug, e.g. shoes-boots')
    .max(60),
  subcategory: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]*$/, 'Subcategory must be a slug, e.g. trainers')
    .max(60)
    .optional(),
  stock: z.coerce.number().int().min(0).max(1000000),
  imageUrl: imageRef.optional().or(z.literal('')),
  images: z.array(imageRef).max(12, 'Up to 12 photos per product').optional(),
  brand: z.string().trim().max(60).optional(),
  material: z.string().trim().max(60).optional(),
  color: z.string().trim().max(40).optional(),
  sizes: z.array(z.string().trim().min(1).max(20)).max(30).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
  weight: z.coerce.number().min(0).optional(),
  isActive: z.boolean().optional(),
};
// Department, category and subcategory must fit config/taxonomy.json. An update
// that changes any of them sends department and category together.
const checkPlacement = (p, ctx) => {
  if (p.department === undefined && p.category === undefined && p.subcategory === undefined) return;
  if (p.department === undefined || p.category === undefined) {
    ctx.addIssue({ code: 'custom', path: [p.department === undefined ? 'department' : 'category'], message: 'Give department and category together' });
    return;
  }
  const problem = placementProblem(p);
  if (problem) ctx.addIssue({ code: 'custom', path: [/^Subcategory/.test(problem) ? 'subcategory' : 'category'], message: problem });
};
const productCreate = z.object(productFields).strict().superRefine(checkPlacement);
const productUpdate = z.object(productFields).partial().strict().superRefine(checkPlacement);

const orderStatusUpdate = z.object({
  status: z.enum(['pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded']),
  note: z.string().trim().max(500).optional(),
  trackingNumber: z.string().trim().max(100).optional(),
});

const pageQuery = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded']).optional(),
  q: z.string().trim().max(100).optional(),
});

const idParam = (key) => z.object({ [key]: objectId });

// Daily price check (/api/price-sync). Supplier paths are site-relative.
const syncSku = z.string().trim().min(1).max(64);
const priceSyncListQuery = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(1000).default(500),
});
const priceSyncSources = z.object({
  items: z
    .array(
      z
        .object({
          sku: syncSku,
          sourceUrl: z
            .string()
            .trim()
            .regex(/^\/[A-Za-z0-9\-._~/%]+$/, 'sourceUrl must be a site path')
            .max(300)
            .optional(),
          sourceCode: z
            .string()
            .trim()
            .regex(/^[A-Za-z0-9-]+$/)
            .max(40)
            .optional(),
          sourceSize: z.string().trim().max(40).optional(),
          priceLocked: z.boolean().optional(),
          price: z.number().positive().max(100000).optional(),
        })
        .strict()
    )
    .min(1)
    .max(1000),
});
const priceSyncApply = z.object({
  results: z
    .array(
      z
        .object({
          sku: syncSku,
          supplierPrice: z.number().positive().max(100000).nullable(),
          sizes: z.array(z.string().trim().min(1).max(20)).max(40).optional(),
        })
        .strict()
    )
    .min(1)
    .max(1000),
});
const priceSyncReport = z.object({
  checked: z.number().int().min(0).max(1000000).default(0),
  pagesChecked: z.number().int().min(0).max(1000000).default(0),
  unreachable: z.number().int().min(0).max(1000000).default(0),
  warning: z.string().max(500).default(''),
  changes: z
    .array(
      z.object({
        sku: syncSku,
        name: z.string().max(200),
        type: z.enum(['price', 'hidden', 'back', 'sizes']),
        from: z.union([z.number(), z.string().max(300)]).optional(),
        to: z.union([z.number(), z.string().max(300)]).optional(),
        reason: z.string().max(200).optional(),
      })
    )
    .max(20000)
    .default([]),
});

module.exports = {
  priceSyncListQuery,
  priceSyncSources,
  priceSyncApply,
  priceSyncReport,
  MAX_PER_ITEM,
  objectId,
  password,
  register,
  login,
  forgotPassword,
  resetPassword,
  emailCode,
  googleLogin,
  mfaCode,
  productListQuery,
  cartAdd,
  cartUpdate,
  cartRemove,
  discountCode,
  checkout,
  paymentMethod,
  resumePayment,
  productCreate,
  productUpdate,
  orderStatusUpdate,
  homeContent,
  businessDetails,
  mailingListOffer,
  contactMessage,
  messageStatus,
  messageReply,
  messageListQuery,
  pageQuery,
  idParam,
};
