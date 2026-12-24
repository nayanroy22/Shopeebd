import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import { buildCouriersForPhone, createInitialStore } from './server/data.ts';
import {
  generateCallConfirmation,
  generateChatReply,
  synthesizeCallSpeech,
} from './server/gemini.ts';
import type {
  AdminUser,
  AuditLog,
  CallRecord,
  ChatThread,
  CourierKey,
  CustomerAccount,
  CustomerSessionUser,
  FraudCheckRecord,
  LandingPage,
  MobileRecharge,
  Order,
  OrderStatus,
  PrintJob,
  Product,
  StoreSnapshot,
  TelecomOperator,
} from './src/types.ts';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

interface StoredAdminAuth {
  email: string;
  name: string;
  role: 'Super Admin' | 'Operations' | 'Support';
  salt: string;
  hash: string;
  pinHash?: string;
  pinSalt?: string;
  pinEnabled: boolean;
  claimedAt: string;
}

interface SessionPayload {
  email: string;
  name: string;
  role: 'Super Admin' | 'Operations' | 'Support';
  exp: number;
  nonce: string;
}

interface AuthenticatedRequest extends Request {
  adminUser?: AdminUser;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadStore(): StoreSnapshot {
  ensureDataDir();
  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as StoreSnapshot;
      if (
        parsed &&
        parsed.schemaVersion === 3 &&
        Array.isArray(parsed.products) &&
        Array.isArray(parsed.orders) &&
        Array.isArray(parsed.businesses)
      ) {
        if (!Array.isArray(parsed.prescriptions)) parsed.prescriptions = [];
        if (!Array.isArray(parsed.customers)) parsed.customers = [];
        if (!Array.isArray(parsed.printJobs)) parsed.printJobs = [];
        if (!Array.isArray(parsed.recharges)) parsed.recharges = [];
        return parsed;
      }
    } catch {
      // Fall back to fresh initial seed if store file is malformed or outdated
    }
  }
  const seed = createInitialStore();
  saveStore(seed);
  return seed;
}

function saveStore(snapshot: StoreSnapshot) {
  ensureDataDir();
  const tmp = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(snapshot, null, 2), 'utf8');
  fs.renameSync(tmp, STORE_FILE);
}

function loadAdminAuth(): StoredAdminAuth | null {
  ensureDataDir();
  if (!fs.existsSync(AUTH_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8')) as StoredAdminAuth;
  } catch {
    return null;
  }
}

function saveAdminAuth(auth: StoredAdminAuth) {
  ensureDataDir();
  const tmp = `${AUTH_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(auth, null, 2), 'utf8');
  fs.renameSync(tmp, AUTH_FILE);
}

function hashSecret(secret: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { salt, hash };
}

function verifySecret(secret: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(secret, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(user: AdminUser): string {
  const payload: SessionPayload = {
    email: user.email,
    name: user.name,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): AdminUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.exp || Date.now() > payload.exp) return null;
    return { email: payload.email, name: payload.name, role: payload.role };
  } catch {
    return null;
  }
}

// Simple sliding-window rate limiter (Layer 5 protection)
const rateBuckets = new Map<string, number[]>();
function isRateLimited(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const existing = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (existing.length >= maxRequests) {
    rateBuckets.set(key, existing);
    return true;
  }
  existing.push(now);
  rateBuckets.set(key, existing);
  return false;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || '127.0.0.1';
}

let store: StoreSnapshot = loadStore();

function recordAudit(
  actor: string,
  role: string,
  action: string,
  target: string,
  ip: string,
  severity: AuditLog['severity'] = 'info',
) {
  const entry: AuditLog = {
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    actor,
    role,
    action,
    target,
    ip,
    severity,
    timestamp: new Date().toISOString(),
  };
  store.auditLogs.unshift(entry);
  store.auditLogs = store.auditLogs.slice(0, 100);
}

function makeOrderNo(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `#SB${yy}${mm}${dd}${rand}`;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || `offer-${Date.now()}`;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const user = verifyToken(header.slice(7).trim());
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  req.adminUser = user;
  next();
}

function signCustomerToken(user: CustomerSessionUser): string {
  const payload = { id: user.id, phone: user.phone, email: user.email, exp: Date.now() + 1000 * 60 * 60 * 24 * 7, kind: 'customer' };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyCustomerToken(token: string): CustomerAccount | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      id?: string;
      exp?: number;
      kind?: string;
    };
    if (payload.kind !== 'customer' || !payload.exp || Date.now() > payload.exp || !payload.id) return null;
    return (store.customers || []).find((c) => c.id === payload.id) || null;
  } catch {
    return null;
  }
}

function toSafeCustomer(c: CustomerAccount): CustomerSessionUser {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email,
    city: c.city,
    address: c.address,
    createdAt: c.createdAt,
  };
}

function isSafeImageDataUrlOrPath(val: string): boolean {
  if (!val) return true;
  if (val.startsWith('/src/') || val.startsWith('/assets/')) return true;
  if (/^https?:\/\//i.test(val) && val.length <= 500) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/.test(val) && val.length <= 4_800_000) return true;
  return false;
}

function isSafePrintFileDataUrl(val: string): boolean {
  if (!val) return false;
  const okMime = /^data:(image\/(jpeg|jpg|png|webp)|application\/pdf);base64,/.test(val);
  return okMime && val.length <= 8_000_000;
}

interface CustomerAuthRequest extends Request {
  customer?: CustomerAccount;
}

function requireCustomer(req: CustomerAuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to your ShoppeeBD account.' });
    return;
  }
  const customer = verifyCustomerToken(header.slice(7).trim());
  if (!customer) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.customer = customer;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // ===========================================================================
  // PUBLIC STOREFRONT API
  // ===========================================================================

  app.get('/api/store/public', (_req, res) => {
    res.json({
      businesses: store.businesses,
      brands: store.brands,
      testimonials: store.testimonials,
      products: store.products,
      categories: store.categories,
      landingPages: store.landingPages.filter((lp) => lp.status === 'Published'),
      activeCouponCount: store.coupons.filter((c) => c.active).length,
      aiCallingActive: store.callingSettings.autoCallEnabled,
    });
  });

  app.post('/api/products/:id/reviews', (req, res) => {
    const ip = getClientIp(req);
    if (isRateLimited(`review:${ip}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many review submissions. Please wait a moment.' });
      return;
    }
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const author = String(req.body?.author || '').trim().slice(0, 60);
    const comment = String(req.body?.comment || '').trim().slice(0, 500);
    const rating = Math.max(1, Math.min(5, Math.round(Number(req.body?.rating) || 5)));
    if (!author || !comment) {
      res.status(400).json({ error: 'Please provide your name and review comment.' });
      return;
    }
    if (!Array.isArray(product.reviews)) {
      product.reviews = [];
    }
    const review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      author,
      rating,
      comment,
      verified: true,
      createdAt: new Date().toISOString(),
    };
    product.reviews.unshift(review);
    const avg = product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length;
    product.rating = Number(avg.toFixed(1));
    product.reviewCount = product.reviews.length;
    saveStore(store);
    res.status(201).json({ product, review });
  });

  app.get('/api/landing/:slug', (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const page = store.landingPages.find((lp) => lp.slug.toLowerCase() === slug);
    if (!page) {
      res.status(404).json({ error: 'Landing page not found.' });
      return;
    }
    page.views += 1;
    saveStore(store);
    const product = store.products.find((p) => p.id === page.productId) || null;
    res.json({ page, product });
  });

  app.post('/api/coupons/validate', (req, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const subtotal = Number(req.body?.subtotal || 0);
    const coupon = store.coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (!coupon) {
      res.status(404).json({ error: 'Invalid or inactive coupon code.' });
      return;
    }
    if (coupon.usedCount >= coupon.maxUses) {
      res.status(400).json({ error: 'Coupon usage limit reached.' });
      return;
    }
    if (subtotal < coupon.minOrder) {
      res.status(400).json({ error: `Minimum order of ৳${coupon.minOrder} required.` });
      return;
    }
    const discount =
      coupon.type === 'percent'
        ? Math.round((subtotal * coupon.value) / 100)
        : Math.min(coupon.value, subtotal);
    res.json({ code: coupon.code, discount, type: coupon.type, value: coupon.value });
  });

  app.post('/api/checkout/incomplete', (req, res) => {
    const phone = String(req.body?.phone || '').replace(/\D/g, '');
    if (phone.length < 10) {
      res.status(400).json({ error: 'Valid phone number required.' });
      return;
    }
    const existing = store.incompleteCheckouts.find((c) => c.phone === phone && c.status === 'Open');
    if (existing) {
      existing.customerName = String(req.body?.customerName || existing.customerName).slice(0, 80);
      existing.address = String(req.body?.address || existing.address).slice(0, 200);
      existing.itemsSummary = String(req.body?.itemsSummary || existing.itemsSummary).slice(0, 200);
      existing.estimatedTotal = Math.max(0, Number(req.body?.estimatedTotal || existing.estimatedTotal));
      saveStore(store);
      res.json({ checkout: existing });
      return;
    }
    const entry = {
      id: `inc-${crypto.randomUUID().slice(0, 8)}`,
      customerName: String(req.body?.customerName || 'Guest Customer').slice(0, 80),
      phone,
      address: String(req.body?.address || '').slice(0, 200),
      itemsSummary: String(req.body?.itemsSummary || 'Cart items').slice(0, 200),
      estimatedTotal: Math.max(0, Number(req.body?.estimatedTotal || 0)),
      source: String(req.body?.source || 'Storefront').slice(0, 40),
      status: 'Open' as const,
      createdAt: new Date().toISOString(),
    };
    store.incompleteCheckouts.unshift(entry);
    saveStore(store);
    res.status(201).json({ checkout: entry });
  });

  app.post('/api/orders', (req, res) => {
    const ip = getClientIp(req);
    if (isRateLimited(`order:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many order requests. Please wait a moment.' });
      return;
    }

    const customerName = String(req.body?.customerName || '').trim().slice(0, 80);
    const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(0, 15);
    const address = String(req.body?.address || '').trim().slice(0, 240);
    const city = String(req.body?.city || 'Dhaka').trim().slice(0, 60);
    const note = String(req.body?.note || '').trim().slice(0, 240);
    const paymentMethodRaw = String(req.body?.paymentMethod || 'COD');
    const paymentMethod = (['COD', 'bKash', 'Nagad', 'Card'].includes(paymentMethodRaw)
      ? paymentMethodRaw
      : 'COD') as Order['paymentMethod'];
    const sourceRaw = String(req.body?.source || 'Storefront');
    const source = (['Storefront', 'Landing Page', 'POS', 'AI Chat'].includes(sourceRaw)
      ? sourceRaw
      : 'Storefront') as Order['source'];
    const landingSlug = req.body?.landingSlug ? String(req.body.landingSlug).slice(0, 80) : undefined;
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!customerName || phone.length < 10 || !address || rawItems.length === 0) {
      res.status(400).json({ error: 'Please complete name, phone, address, and at least one item.' });
      return;
    }

    // Recompute prices server-side from catalog so clients cannot tamper with prices
    const verifiedItems: Order['items'] = [];
    const attachedPrintJobIds: string[] = [];
    for (const item of rawItems) {
      const product = store.products.find((p) => p.id === item.productId);
      if (!product) continue;
      const qty = Math.max(1, Math.min(50, Math.floor(Number(item.qty) || 1)));
      if (item.printJobId) {
        const job = (store.printJobs || []).find((j) => j.id === String(item.printJobId));
        if (job) {
          attachedPrintJobIds.push(job.id);
          verifiedItems.push({
            productId: product.id,
            name: `${job.jobType}: ${job.fileName}`,
            variant: `${job.paperSize} · ${job.pages}p · ${job.binding}`,
            price: Math.max(10, Math.round(job.estimatedTotal / Math.max(1, job.copies))),
            qty: Math.max(1, job.copies),
            image: '',
            visualKey: 'photocopy',
          });
          continue;
        }
      }
      const matchedVariant = product.variants.find((v) => v.label === item.variant);
      const unitPrice = matchedVariant ? matchedVariant.price : product.price;
      verifiedItems.push({
        productId: product.id,
        name: product.name,
        variant: matchedVariant ? matchedVariant.label : String(item.variant || product.unit).slice(0, 80),
        price: unitPrice,
        qty,
        image: product.image,
        visualKey: product.visualKey,
      });
    }

    if (verifiedItems.length === 0) {
      res.status(400).json({ error: 'No valid products found in order.' });
      return;
    }

    // Check blocked customer list
    const isBlocked = store.blockedCustomers.some((b) => b.phone === phone);
    if (isBlocked && source !== 'POS') {
      res.status(403).json({
        error: 'This phone number requires manual phone verification. Please contact support.',
      });
      return;
    }

    const subtotal = verifiedItems.reduce((sum, i) => sum + i.price * i.qty, 0);
    const deliveryMode: 'instant' | 'standard' =
      req.body?.deliveryMode === 'instant' ? 'instant' : 'standard';
    const deliveryCharge =
      deliveryMode === 'instant'
        ? city.toLowerCase() === 'dhaka'
          ? 50
          : 90
        : subtotal >= 3500
          ? 0
          : city.toLowerCase() === 'dhaka'
            ? 60
            : 120;

    let discount = 0;
    let appliedCoupon: string | undefined;
    if (req.body?.couponCode) {
      const code = String(req.body.couponCode).trim().toUpperCase();
      const coupon = store.coupons.find(
        (c) => c.code.toUpperCase() === code && c.active && c.usedCount < c.maxUses && subtotal >= c.minOrder,
      );
      if (coupon) {
        discount =
          coupon.type === 'percent'
            ? Math.round((subtotal * coupon.value) / 100)
            : Math.min(coupon.value, subtotal);
        coupon.usedCount += 1;
        appliedCoupon = coupon.code;
      }
    }

    const total = Math.max(0, subtotal + deliveryCharge - discount);
    const fraudCheck = buildCouriersForPhone(phone);

    const newOrder: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNo: makeOrderNo(),
      customerName,
      phone,
      address,
      city,
      note: note || undefined,
      items: verifiedItems,
      subtotal,
      deliveryCharge,
      discount,
      total,
      couponCode: appliedCoupon,
      paymentMethod,
      source,
      landingSlug,
      status: source === 'POS' ? 'Confirmed' : 'Pending',
      deliveryMode,
      courier: deliveryMode === 'instant' ? 'shoppeebd_express' : undefined,
      trackingCode:
        deliveryMode === 'instant'
          ? `EXP-${Math.floor(100000 + Math.random() * 899999)}`
          : undefined,
      fraudRate: fraudCheck.deliveryRate,
      createdAt: new Date().toISOString(),
    };

    store.orders.unshift(newOrder);

    for (const jobId of attachedPrintJobIds) {
      const job = (store.printJobs || []).find((j) => j.id === jobId);
      if (job) job.orderNo = newOrder.orderNo;
    }

    // Deduct stock safely
    for (const item of verifiedItems) {
      const product = store.products.find((p) => p.id === item.productId);
      if (product) {
        product.stock = Math.max(0, product.stock - item.qty);
      }
    }

    // Track landing page conversion if ordered via landing page
    if (landingSlug) {
      const lp = store.landingPages.find((p) => p.slug === landingSlug);
      if (lp) lp.orders += 1;
    }

    // Mark matching incomplete checkout as recovered
    const inc = store.incompleteCheckouts.find((c) => c.phone === phone && c.status === 'Open');
    if (inc) inc.status = 'Recovered';

    // Add to AI call queue if auto-call enabled & not POS
    if (store.callingSettings.autoCallEnabled && source !== 'POS') {
      const callRecord: CallRecord = {
        id: `call-${crypto.randomUUID().slice(0, 8)}`,
        orderId: newOrder.id,
        orderNo: newOrder.orderNo,
        customerName: newOrder.customerName,
        phone: newOrder.phone,
        orderTotal: newOrder.total,
        orderStatus: newOrder.status,
        callStatus: 'Waiting',
        attempts: 0,
        maxAttempts: store.callingSettings.maxRetries,
        durationSec: 0,
        language: store.callingSettings.defaultLanguage,
        lastAttemptAt: new Date().toISOString(),
        summary: 'Queued for automatic AI order confirmation call.',
        transcript: [],
      };
      store.calls.unshift(callRecord);
    }

    // Record fraud check snapshot
    const fraudEntry: FraudCheckRecord = {
      id: `frd-${crypto.randomUUID().slice(0, 8)}`,
      ...fraudCheck,
      customerName: newOrder.customerName,
      orderNo: newOrder.orderNo,
      checkedAt: new Date().toISOString(),
    };
    store.fraudHistory.unshift(fraudEntry);
    store.fraudHistory = store.fraudHistory.slice(0, 40);
    store.dailyFraudChecks = Math.min(store.dailyFraudLimit, store.dailyFraudChecks + 1);

    saveStore(store);
    res.status(201).json({ order: newOrder });
  });

  app.get('/api/orders/track', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) {
      res.status(400).json({ error: 'Enter an order number or phone number.' });
      return;
    }
    const cleanPhone = q.replace(/\D/g, '');
    const matched = store.orders
      .filter(
        (o) =>
          o.orderNo.toLowerCase() === q ||
          o.orderNo.toLowerCase() === `#${q}` ||
          (cleanPhone.length >= 8 && o.phone.includes(cleanPhone)),
      )
      .map((o) => ({
        orderNo: o.orderNo,
        customerName: o.customerName,
        city: o.city,
        status: o.status,
        courier: o.courier,
        trackingCode: o.trackingCode,
        total: o.total,
        paymentMethod: o.paymentMethod,
        createdAt: o.createdAt,
        items: o.items,
      }));
    res.json({ orders: matched });
  });

  // ===========================================================================
  // PUBLIC PHARMACY PRESCRIPTION UPLOAD & QUOTATION API
  // ===========================================================================

  app.post('/api/prescriptions', (req, res) => {
    const ip = getClientIp(req);
    if (isRateLimited(`rx:${ip}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many prescription uploads. Please wait a moment.' });
      return;
    }
    const customerName = String(req.body?.customerName || '').trim().slice(0, 80);
    const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(0, 15);
    const address = String(req.body?.address || '').trim().slice(0, 240);
    const city = String(req.body?.city || 'Dhaka').trim().slice(0, 60);
    const notes = String(req.body?.notes || '').trim().slice(0, 400);
    const fileName = String(req.body?.fileName || 'prescription.jpg').trim().slice(0, 100);
    const imageDataUrl = String(req.body?.imageDataUrl || '');
    const requestedProductId = req.body?.requestedProductId ? String(req.body.requestedProductId).slice(0, 60) : undefined;
    const requestedProductName = req.body?.requestedProductName ? String(req.body.requestedProductName).slice(0, 140) : undefined;

    if (!customerName || phone.length < 10 || !address) {
      res.status(400).json({ error: 'Please enter your name, valid phone number, and delivery address.' });
      return;
    }
    // Strict data URL validation (only safe raster images <= 3.5MB base64)
    if (imageDataUrl) {
      const okMime = /^data:image\/(jpeg|jpg|png|webp);base64,/.test(imageDataUrl);
      if (!okMime || imageDataUrl.length > 4_800_000) {
        res.status(400).json({ error: 'Prescription must be a JPG, PNG, or WebP image under 3MB.' });
        return;
      }
    }

    if (!Array.isArray(store.prescriptions)) store.prescriptions = [];
    const now = new Date();
    const refNo = `RX-${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const rx = {
      id: `rx-${crypto.randomUUID().slice(0, 8)}`,
      refNo,
      customerName,
      phone,
      address,
      city,
      notes: notes || undefined,
      fileName,
      imageDataUrl,
      requestedProductId,
      requestedProductName,
      status: 'Pending Review' as const,
      quoteItems: [],
      quoteDeliveryFee: city.toLowerCase() === 'dhaka' ? 50 : 90,
      quoteDiscount: 0,
      quoteTotal: 0,
      createdAt: now.toISOString(),
    };
    store.prescriptions.unshift(rx);
    saveStore(store);
    res.status(201).json({ prescription: rx });
  });

  app.get('/api/prescriptions/track', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const cleanPhone = q.replace(/\D/g, '');
    if (!q) {
      res.status(400).json({ error: 'Enter your phone number or RX reference code.' });
      return;
    }
    const list = (store.prescriptions || []).filter(
      (r) =>
        r.refNo.toLowerCase() === q ||
        (cleanPhone.length >= 8 && r.phone.includes(cleanPhone)),
    );
    res.json({ prescriptions: list });
  });

  app.post('/api/prescriptions/:id/accept', (req, res) => {
    const rx = (store.prescriptions || []).find((r) => r.id === req.params.id);
    if (!rx) {
      res.status(404).json({ error: 'Prescription request not found.' });
      return;
    }
    if (rx.status !== 'Quoted') {
      res.status(400).json({ error: 'Only quoted prescriptions can be accepted.' });
      return;
    }
    const orderNo = makeOrderNo();
    const subtotal = rx.quoteItems.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    const total = Math.max(0, subtotal + rx.quoteDeliveryFee - rx.quoteDiscount);
    const newOrder: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNo,
      customerName: rx.customerName,
      phone: rx.phone,
      address: rx.address,
      city: rx.city,
      note: `Verified Rx Order (${rx.refNo})`,
      items: rx.quoteItems.map((qi, idx) => ({
        productId: rx.requestedProductId || `rx-item-${idx}`,
        name: qi.name,
        variant: qi.dosage || 'Pharmacist Verified',
        price: qi.unitPrice,
        qty: qi.qty,
        image: '',
        visualKey: 'medicine_rx',
      })),
      subtotal,
      deliveryCharge: rx.quoteDeliveryFee,
      discount: rx.quoteDiscount,
      total,
      paymentMethod: 'COD',
      source: 'Storefront',
      status: 'Confirmed',
      deliveryMode: 'instant',
      courier: 'shoppeebd_express',
      trackingCode: `EXP-${Math.floor(100000 + Math.random() * 899999)}`,
      prescriptionId: rx.id,
      fraudRate: 95,
      createdAt: new Date().toISOString(),
    };
    store.orders.unshift(newOrder);
    rx.status = 'Approved';
    rx.orderNo = orderNo;
    saveStore(store);
    res.json({ prescription: rx, order: newOrder });
  });

  // ===========================================================================
  // CUSTOMER ACCOUNT, AUTH & DASHBOARD API
  // ===========================================================================

  app.post('/api/customer/register', (req, res) => {
    const ip = getClientIp(req);
    if (isRateLimited(`cust-reg:${ip}`, 12, 60_000)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a moment.' });
      return;
    }
    const name = String(req.body?.name || '').trim().slice(0, 80);
    const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(0, 15);
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 120);
    const password = String(req.body?.password || '');
    const city = String(req.body?.city || 'Dhaka').trim().slice(0, 60);
    const address = String(req.body?.address || '').trim().slice(0, 240);

    if (!name || phone.length < 10 || password.length < 6) {
      res.status(400).json({ error: 'Enter name, valid phone (10–11 digits), and password (6+ characters).' });
      return;
    }
    if (!Array.isArray(store.customers)) store.customers = [];
    const exists = store.customers.find(
      (c) => c.phone === phone || (email && c.email && c.email === email),
    );
    if (exists) {
      res.status(409).json({ error: 'An account with this phone or email already exists. Please sign in.' });
      return;
    }
    const { salt, hash } = hashSecret(password);
    const account: CustomerAccount = {
      id: `cust-${crypto.randomUUID().slice(0, 8)}`,
      name,
      phone,
      email,
      city,
      address,
      salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };
    store.customers.unshift(account);
    saveStore(store);
    const user = toSafeCustomer(account);
    const token = signCustomerToken(user);
    res.status(201).json({ token, user });
  });

  app.post('/api/customer/login', (req, res) => {
    const ip = getClientIp(req);
    if (isRateLimited(`cust-login:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
      return;
    }
    const identifier = String(req.body?.identifier || '').trim().toLowerCase();
    const cleanPhone = identifier.replace(/\D/g, '');
    const password = String(req.body?.password || '');
    const account = (store.customers || []).find(
      (c) =>
        (cleanPhone.length >= 10 && c.phone === cleanPhone) ||
        (identifier.includes('@') && c.email === identifier),
    );
    if (!account || !verifySecret(password, account.salt, account.passwordHash)) {
      res.status(401).json({ error: 'Invalid phone/email or password.' });
      return;
    }
    const user = toSafeCustomer(account);
    const token = signCustomerToken(user);
    res.json({ token, user });
  });

  app.get('/api/customer/me', requireCustomer, (req: CustomerAuthRequest, res) => {
    res.json({ user: toSafeCustomer(req.customer!) });
  });

  app.patch('/api/customer/profile', requireCustomer, (req: CustomerAuthRequest, res) => {
    const cust = req.customer!;
    if (req.body?.name) cust.name = String(req.body.name).trim().slice(0, 80);
    if (req.body?.email !== undefined) cust.email = String(req.body.email).trim().toLowerCase().slice(0, 120);
    if (req.body?.city) cust.city = String(req.body.city).trim().slice(0, 60);
    if (req.body?.address !== undefined) cust.address = String(req.body.address).trim().slice(0, 240);
    saveStore(store);
    res.json({ user: toSafeCustomer(cust) });
  });

  app.get('/api/customer/dashboard', requireCustomer, (req: CustomerAuthRequest, res) => {
    const cust = req.customer!;
    const orders = store.orders.filter((o) => o.phone === cust.phone);
    const prescriptions = (store.prescriptions || []).filter((p) => p.phone === cust.phone);
    const printJobs = (store.printJobs || []).filter((j) => j.phone === cust.phone);
    const recharges = (store.recharges || []).filter((r) => r.phone === cust.phone);
    res.json({
      user: toSafeCustomer(cust),
      orders,
      prescriptions,
      printJobs,
      recharges,
    });
  });

  // ===========================================================================
  // PRINT / PHOTOGRAPHY FILE UPLOAD API
  // ===========================================================================

  app.post('/api/print-jobs', (req, res) => {
    const ip = getClientIp(req);
    if (isRateLimited(`print:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many print uploads. Please wait a moment.' });
      return;
    }
    const body = req.body || {};
    const fileName = String(body.fileName || 'document.pdf').trim().slice(0, 120);
    const fileMime = String(body.fileMime || 'application/octet-stream').trim().slice(0, 80);
    const fileDataUrl = String(body.fileDataUrl || '');
    if (!isSafePrintFileDataUrl(fileDataUrl)) {
      res.status(400).json({ error: 'Upload a valid PDF, JPG, PNG, or WebP file under 6 MB.' });
      return;
    }

    const paperSize = (['A4', 'A3', '4R Photo', '5R Photo', 'A4 Glossy'].includes(body.paperSize)
      ? body.paperSize
      : 'A4') as PrintJob['paperSize'];
    const printMode = (['bw-single', 'bw-double', 'color-single', 'color-double', 'photo-gloss'].includes(body.printMode)
      ? body.printMode
      : 'bw-single') as PrintJob['printMode'];
    const binding = (['none', 'spiral', 'hardcover'].includes(body.binding)
      ? body.binding
      : 'none') as PrintJob['binding'];
    const jobType = (['Document Print', 'Photocopy', 'Photo Print', 'Thesis Binding'].includes(body.jobType)
      ? body.jobType
      : 'Document Print') as PrintJob['jobType'];
    const pages = Math.max(1, Math.min(2000, Math.floor(Number(body.pages) || 1)));
    const copies = Math.max(1, Math.min(200, Math.floor(Number(body.copies) || 1)));

    const rateMap: Record<PrintJob['printMode'], number> = {
      'bw-single': paperSize === 'A3' ? 5 : 2.5,
      'bw-double': paperSize === 'A3' ? 8 : 4,
      'color-single': paperSize === 'A3' ? 20 : 10,
      'color-double': paperSize === 'A3' ? 32 : 16,
      'photo-gloss': paperSize === '4R Photo' ? 18 : paperSize === '5R Photo' ? 30 : 55,
    };
    const bindingFee = binding === 'spiral' ? 45 : binding === 'hardcover' ? 180 : 0;
    const estimatedTotal = Math.max(10, Math.round(pages * rateMap[printMode] + bindingFee)) * copies;

    if (!Array.isArray(store.printJobs)) store.printJobs = [];
    const jobNo = `PRT-${String(new Date().getFullYear()).slice(-2)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const job: PrintJob = {
      id: `prt-${crypto.randomUUID().slice(0, 8)}`,
      jobNo,
      customerName: String(body.customerName || 'Storefront Customer').trim().slice(0, 80),
      phone: String(body.phone || '').replace(/\D/g, '').slice(0, 15),
      city: String(body.city || 'Dhaka').trim().slice(0, 60),
      address: String(body.address || '').trim().slice(0, 240),
      jobType,
      paperSize,
      printMode,
      pages,
      copies,
      binding,
      notes: String(body.notes || '').trim().slice(0, 240) || undefined,
      fileName,
      fileMime,
      fileDataUrl,
      estimatedTotal,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    store.printJobs.unshift(job);
    saveStore(store);
    res.status(201).json({ printJob: job });
  });

  // ===========================================================================
  // MOBILE RECHARGE, FLEXILOAD & DATA PACKAGES API
  // ===========================================================================

  app.post('/api/recharges', (req, res) => {
    const ip = getClientIp(req);
    if (isRateLimited(`rch:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many recharge requests. Please wait a moment.' });
      return;
    }
    const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(0, 11);
    if (!/^01[3-9]\d{8}$/.test(phone)) {
      res.status(400).json({ error: 'Enter a valid 11-digit Bangladeshi mobile number (013–019).' });
      return;
    }
    const validOps: TelecomOperator[] = ['Grameenphone', 'Robi', 'Airtel', 'Banglalink', 'Teletalk'];
    const operator = (validOps.includes(req.body?.operator) ? req.body.operator : 'Grameenphone') as TelecomOperator;
    const connectionType = req.body?.connectionType === 'Postpaid' ? 'Postpaid' : 'Prepaid';
    const packType = (['Flexiload', 'Data Pack', 'Minute & Combo'].includes(req.body?.packType)
      ? req.body.packType
      : 'Flexiload') as MobileRecharge['packType'];
    const amount = Math.round(Number(req.body?.amount || 0));
    if (amount < 10 || amount > 10000) {
      res.status(400).json({ error: 'Recharge amount must be between ৳10 and ৳10,000.' });
      return;
    }
    const paymentMethod = (['bKash', 'Nagad', 'Rocket', 'Card'].includes(req.body?.paymentMethod)
      ? req.body.paymentMethod
      : 'bKash') as MobileRecharge['paymentMethod'];

    if (!Array.isArray(store.recharges)) store.recharges = [];
    const recharge: MobileRecharge = {
      id: `rch-${crypto.randomUUID().slice(0, 8)}`,
      trxId: `FLX${Date.now().toString().slice(-6)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      phone,
      operator,
      connectionType,
      packType,
      packTitle: String(req.body?.packTitle || `Flexiload ৳${amount}`).trim().slice(0, 120),
      amount,
      paymentMethod,
      status: 'Completed',
      createdAt: new Date().toISOString(),
    };
    store.recharges.unshift(recharge);
    saveStore(store);
    res.status(201).json({ recharge });
  });

  app.get('/api/recharges/track', (req, res) => {
    const cleanPhone = String(req.query.phone || '').replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      res.status(400).json({ error: 'Enter a valid mobile number.' });
      return;
    }
    const list = (store.recharges || []).filter((r) => r.phone === cleanPhone);
    res.json({ recharges: list });
  });

  // ===========================================================================
  // PUBLIC STOREFRONT AI CHAT (Synced with Admin AI Chat Inbox)
  // ===========================================================================

  app.post('/api/chat/session', (req, res) => {
    const customerName = String(req.body?.customerName || '').trim().slice(0, 60);
    const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(0, 15);
    if (!customerName || phone.length < 10) {
      res.status(400).json({ error: 'Please provide your name and phone number.' });
      return;
    }
    let thread = store.chats.find((c) => c.phone === phone);
    if (!thread) {
      const initials = customerName
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || 'CU';
      const palette = ['#E0E7FF', '#EDE9FE', '#FFEDD5', '#DBEAFE', '#DCFCE7'];
      thread = {
        id: `chat-${crypto.randomUUID().slice(0, 8)}`,
        customerName,
        phone,
        initials,
        avatarColor: palette[store.chats.length % palette.length],
        online: true,
        unreadCount: 0,
        aiEnabled: true,
        handledByStaff: false,
        lastActiveAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        messages: [],
      };
      store.chats.unshift(thread);
      saveStore(store);
    } else {
      thread.online = true;
      thread.customerName = customerName;
      saveStore(store);
    }
    res.json({ thread });
  });

  app.get('/api/chat/thread/:id', (req, res) => {
    const thread = store.chats.find((c) => c.id === req.params.id);
    if (!thread) {
      res.status(404).json({ error: 'Chat session not found.' });
      return;
    }
    res.json({ thread });
  });

  app.post('/api/chat/message', async (req, res) => {
    const ip = getClientIp(req);
    if (isRateLimited(`chat:${ip}`, 20, 60_000)) {
      res.status(429).json({ error: 'Sending messages too fast. Please wait a moment.' });
      return;
    }
    const threadId = String(req.body?.threadId || '');
    const text = String(req.body?.text || '').trim().slice(0, 1000);
    if (!threadId || !text) {
      res.status(400).json({ error: 'Message text is required.' });
      return;
    }
    const thread = store.chats.find((c) => c.id === threadId);
    if (!thread) {
      res.status(404).json({ error: 'Chat thread not found.' });
      return;
    }

    const customerMsg = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      sender: 'customer' as const,
      text,
      timestamp: new Date().toISOString(),
    };
    thread.messages.push(customerMsg);
    thread.unreadCount += 1;
    thread.lastActiveAt = customerMsg.timestamp;
    thread.online = true;

    let aiReplyError: string | undefined;
    if (thread.aiEnabled) {
      try {
        const replyText = await generateChatReply({
          customerName: thread.customerName,
          userMessage: text,
          history: thread.messages,
          products: store.products,
        });
        const aiMsg = {
          id: `msg-${crypto.randomUUID().slice(0, 8)}`,
          sender: 'ai' as const,
          text: replyText,
          timestamp: new Date().toISOString(),
        };
        thread.messages.push(aiMsg);
        thread.lastActiveAt = aiMsg.timestamp;
      } catch (err) {
        aiReplyError = err instanceof Error ? err.message : 'Unable to reach AI chat assistant.';
      }
    }

    saveStore(store);
    res.json({ thread, aiReplyError });
  });

  // ===========================================================================
  // 6-LAYER ADMIN AUTHENTICATION ROUTES
  // ===========================================================================

  app.get('/api/admin/auth/status', (_req, res) => {
    const existing = loadAdminAuth();
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    res.json({
      claimed: Boolean(existing),
      envConfigured,
      pinEnabled: existing ? existing.pinEnabled : false,
      emailHint: existing ? existing.email : undefined,
      securityLayers: store.securityLayers,
    });
  });

  app.post('/api/admin/auth/claim', (req, res) => {
    const ip = getClientIp(req);
    if (isRateLimited(`auth-claim:${ip}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many setup attempts. Please wait a minute.' });
      return;
    }
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({ error: 'Admin passcode is managed via environment settings.' });
      return;
    }
    if (loadAdminAuth()) {
      res.status(409).json({ error: 'Admin account is already configured. Please sign in.' });
      return;
    }
    const name = String(req.body?.name || 'Admin Owner').trim().slice(0, 80);
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 120);
    const password = String(req.body?.password || '');
    const pin = String(req.body?.pin || '').replace(/\D/g, '');

    if (!email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Enter a valid email and a password of at least 6 characters.' });
      return;
    }
    if (pin && pin.length !== 6) {
      res.status(400).json({ error: 'Optional security PIN must be exactly 6 digits.' });
      return;
    }

    const { salt, hash } = hashSecret(password);
    const pinPair = pin.length === 6 ? hashSecret(pin) : undefined;
    const auth: StoredAdminAuth = {
      email,
      name,
      role: 'Super Admin',
      salt,
      hash,
      pinHash: pinPair?.hash,
      pinSalt: pinPair?.salt,
      pinEnabled: Boolean(pinPair),
      claimedAt: new Date().toISOString(),
    };
    saveAdminAuth(auth);

    const user: AdminUser = { email: auth.email, name: auth.name, role: auth.role };
    const token = signToken(user);
    recordAudit(user.name, user.role, 'Claimed initial Super Admin access', user.email, ip, 'warning');
    saveStore(store);

    res.status(201).json({ token, user });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const ip = getClientIp(req);
    if (isRateLimited(`auth-login:${ip}`, 8, 60_000)) {
      recordAudit('Unknown', 'Guest', 'Rate-limited login attempt', ip, ip, 'critical');
      saveStore(store);
      res.status(429).json({ error: 'Too many failed attempts. Locked for 60 seconds.' });
      return;
    }

    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const pin = String(req.body?.pin || '').replace(/\D/g, '');

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      const envHash = hashSecret(envPasscode, 'shoppeebd-env');
      if (!verifySecret(password, envHash.salt, envHash.hash)) {
        res.status(401).json({ error: 'Invalid master passcode.' });
        return;
      }
      const user: AdminUser = {
        email: email || 'admin@shoppeebd.com',
        name: 'Mohammad Ashikul Islam',
        role: 'Super Admin',
      };
      const token = signToken(user);
      recordAudit(user.name, user.role, 'Signed in via master passcode', user.email, ip, 'info');
      saveStore(store);
      res.json({ token, user });
      return;
    }

    const existing = loadAdminAuth();
    if (!existing) {
      res.status(404).json({ error: 'No admin account configured yet. Complete first-run setup.' });
      return;
    }
    if (email !== existing.email || !verifySecret(password, existing.salt, existing.hash)) {
      recordAudit(email || 'Unknown', 'Guest', 'Failed admin login', ip, ip, 'warning');
      saveStore(store);
      res.status(401).json({ error: 'Incorrect email or password.' });
      return;
    }
    if (existing.pinEnabled && existing.pinHash && existing.pinSalt) {
      if (!pin || !verifySecret(pin, existing.pinSalt, existing.pinHash)) {
        res.status(401).json({ error: 'Invalid 6-digit security PIN.' });
        return;
      }
    }

    const user: AdminUser = { email: existing.email, name: existing.name, role: existing.role };
    const token = signToken(user);
    recordAudit(user.name, user.role, 'Signed in to Admin Panel', user.email, ip, 'info');
    saveStore(store);
    res.json({ token, user });
  });

  app.get('/api/admin/auth/me', requireAdmin, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.adminUser });
  });

  // ===========================================================================
  // PROTECTED ADMIN PANEL API
  // ===========================================================================

  app.get('/api/admin/snapshot', requireAdmin, (_req, res) => {
    res.json({
      ...store,
      customers: (store.customers || []).map(toSafeCustomer),
    });
  });

  // AI Calling Agent
  app.post('/api/admin/calls/place', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const query = String(req.body?.orderQuery || req.body?.orderId || '').trim();
    const hint = req.body?.intentHint as 'confirm' | 'cancel' | 'reschedule' | 'auto' | undefined;
    const language = (req.body?.language === 'English' ? 'English' : 'Bangla') as 'Bangla' | 'English';

    if (!query) {
      res.status(400).json({ error: 'Enter an Order ID or Order No.' });
      return;
    }

    const lower = query.toLowerCase();
    const order = store.orders.find(
      (o) =>
        o.id.toLowerCase() === lower ||
        o.orderNo.toLowerCase() === lower ||
        o.orderNo.toLowerCase() === `#${lower}`,
    );

    if (!order) {
      res.status(404).json({ error: `Order "${query}" was not found.` });
      return;
    }

    try {
      const result = await generateCallConfirmation({
        order,
        language,
        agentName: store.callingSettings.agentName,
        openingScript: store.callingSettings.openingScript,
        customerIntentHint: hint || 'auto',
      });

      if (result.outcome === 'Confirmed') {
        order.status = 'Confirmed';
      } else if (result.outcome === 'Cancelled') {
        order.status = 'Cancelled';
      }

      const existingCalls = store.calls.filter((c) => c.orderId === order.id);
      const callRecord: CallRecord = {
        id: `call-${crypto.randomUUID().slice(0, 8)}`,
        orderId: order.id,
        orderNo: order.orderNo,
        customerName: order.customerName,
        phone: order.phone,
        orderTotal: order.total,
        orderStatus: order.status,
        callStatus: result.outcome,
        attempts: existingCalls.length + 1,
        maxAttempts: Math.max(store.callingSettings.maxRetries, existingCalls.length + 1),
        durationSec: result.durationSec,
        language,
        lastAttemptAt: new Date().toISOString(),
        summary: result.summary,
        transcript: result.transcript,
      };

      store.calls.unshift(callRecord);
      recordAudit(
        req.adminUser!.name,
        req.adminUser!.role,
        `Placed AI confirmation call (${result.outcome})`,
        order.orderNo,
        getClientIp(req),
        'info',
      );
      saveStore(store);
      res.json({ call: callRecord, order });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI calling service failed.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/admin/calls/tts', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const text = String(req.body?.text || '').trim();
    const language = (req.body?.language === 'English' ? 'English' : 'Bangla') as 'Bangla' | 'English';
    const voice = String(req.body?.voice || store.callingSettings.voiceName || 'Kore');
    if (!text) {
      res.status(400).json({ error: 'Text is required for audio synthesis.' });
      return;
    }
    try {
      const audioBase64 = await synthesizeCallSpeech({ text, voice, language });
      res.json({ audioBase64, mimeType: 'audio/wav' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Voice synthesis failed.';
      res.status(502).json({ error: message });
    }
  });

  app.put('/api/admin/calling-settings', requireAdmin, (req: AuthenticatedRequest, res) => {
    const body = req.body || {};
    store.callingSettings = {
      ...store.callingSettings,
      autoCallEnabled: typeof body.autoCallEnabled === 'boolean' ? body.autoCallEnabled : store.callingSettings.autoCallEnabled,
      autoQueueActive: typeof body.autoQueueActive === 'boolean' ? body.autoQueueActive : store.callingSettings.autoQueueActive,
      callingWindowStart: String(body.callingWindowStart || store.callingSettings.callingWindowStart).slice(0, 10),
      callingWindowEnd: String(body.callingWindowEnd || store.callingSettings.callingWindowEnd).slice(0, 10),
      maxRetries: Math.max(1, Math.min(5, Number(body.maxRetries) || store.callingSettings.maxRetries)),
      retryDelayMin: Math.max(5, Math.min(180, Number(body.retryDelayMin) || store.callingSettings.retryDelayMin)),
      defaultLanguage: body.defaultLanguage === 'English' ? 'English' : 'Bangla',
      voiceName: ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'].includes(body.voiceName)
        ? body.voiceName
        : store.callingSettings.voiceName,
      agentName: String(body.agentName || store.callingSettings.agentName).slice(0, 60),
      openingScript: String(body.openingScript || store.callingSettings.openingScript).slice(0, 400),
    };
    recordAudit(req.adminUser!.name, req.adminUser!.role, 'Updated AI Calling settings', 'Calling Agent', getClientIp(req));
    saveStore(store);
    res.json({ callingSettings: store.callingSettings });
  });

  // Fraud Checker (6 Couriers)
  app.post('/api/admin/fraud-check', requireAdmin, (req: AuthenticatedRequest, res) => {
    const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(0, 15);
    if (phone.length < 10) {
      res.status(400).json({ error: 'Enter a valid Bangladesh phone number (10–11 digits).' });
      return;
    }
    const matchingOrder = store.orders.find((o) => o.phone === phone);
    const metrics = buildCouriersForPhone(phone);
    const record: FraudCheckRecord = {
      id: `frd-${crypto.randomUUID().slice(0, 8)}`,
      ...metrics,
      customerName: matchingOrder?.customerName || 'Checked Customer',
      orderNo: matchingOrder?.orderNo,
      checkedAt: new Date().toISOString(),
    };
    store.fraudHistory.unshift(record);
    store.fraudHistory = store.fraudHistory.slice(0, 40);
    store.dailyFraudChecks = Math.min(store.dailyFraudLimit, store.dailyFraudChecks + 1);
    recordAudit(req.adminUser!.name, req.adminUser!.role, 'Ran 6-courier fraud check', phone, getClientIp(req));
    saveStore(store);
    res.json({ record, dailyFraudChecks: store.dailyFraudChecks });
  });

  // AI Chat Admin Inbox
  app.post('/api/admin/chats/:id/reply', requireAdmin, (req: AuthenticatedRequest, res) => {
    const thread = store.chats.find((c) => c.id === req.params.id);
    if (!thread) {
      res.status(404).json({ error: 'Chat thread not found.' });
      return;
    }
    const text = String(req.body?.text || '').trim().slice(0, 1000);
    if (!text) {
      res.status(400).json({ error: 'Reply text cannot be empty.' });
      return;
    }
    const msg = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      sender: 'staff' as const,
      text,
      timestamp: new Date().toISOString(),
    };
    thread.messages.push(msg);
    thread.aiEnabled = false; // Manual staff reply pauses AI for this thread
    thread.handledByStaff = true;
    thread.unreadCount = 0;
    thread.lastActiveAt = msg.timestamp;
    recordAudit(req.adminUser!.name, req.adminUser!.role, 'Replied to customer chat (AI paused)', thread.customerName, getClientIp(req));
    saveStore(store);
    res.json({ thread });
  });

  app.patch('/api/admin/chats/:id/toggle-ai', requireAdmin, (req: AuthenticatedRequest, res) => {
    const thread = store.chats.find((c) => c.id === req.params.id);
    if (!thread) {
      res.status(404).json({ error: 'Chat thread not found.' });
      return;
    }
    thread.aiEnabled = Boolean(req.body?.aiEnabled);
    thread.unreadCount = 0;
    saveStore(store);
    res.json({ thread });
  });

  // Landing Page Builder CRUD
  app.post('/api/admin/landing-pages', requireAdmin, (req: AuthenticatedRequest, res) => {
    const body = req.body || {};
    const product = store.products.find((p) => p.id === body.productId) || store.products[0];
    const title = String(body.title || product.name).trim().slice(0, 120);
    let slug = slugify(String(body.slug || title));
    if (store.landingPages.some((lp) => lp.slug === slug)) {
      slug = `${slug}-${Math.floor(10 + Math.random() * 89)}`;
    }
    const nextNum = Math.max(0, ...store.landingPages.map((lp) => lp.numericId)) + 1;
    const lp: LandingPage = {
      id: `lp-${crypto.randomUUID().slice(0, 8)}`,
      numericId: nextNum,
      productId: product.id,
      productName: product.name,
      productImage: product.image,
      productVisualKey: product.visualKey,
      title,
      subtitle: String(body.subtitle || product.shortDesc).slice(0, 260),
      slug,
      isDefault: Boolean(body.isDefault),
      status: body.status === 'Draft' ? 'Draft' : 'Published',
      themeColor: String(body.themeColor || '#E87A14').slice(0, 20),
      offerPrice: Math.max(1, Number(body.offerPrice || product.price)),
      originalPrice: Math.max(1, Number(body.originalPrice || product.originalPrice || product.price)),
      badgeText: String(body.badgeText || 'Special Offer').slice(0, 40),
      guaranteeText: String(body.guaranteeText || 'Inspect on delivery before paying.').slice(0, 160),
      highlights: Array.isArray(body.highlights) && body.highlights.length > 0
        ? body.highlights.map((h: unknown) => String(h).slice(0, 120))
        : ['Lab-tested organic purity', 'Fast nationwide Cash on Delivery', 'Instant AI confirmation call'],
      ctaText: String(body.ctaText || 'Order Now — Cash on Delivery').slice(0, 60),
      views: 0,
      orders: 0,
      createdAt: new Date().toISOString(),
    };
    store.landingPages.unshift(lp);
    recordAudit(req.adminUser!.name, req.adminUser!.role, 'Created landing page', `/offer/${lp.slug}`, getClientIp(req));
    saveStore(store);
    res.status(201).json({ landingPage: lp });
  });

  app.put('/api/admin/landing-pages/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const lp = store.landingPages.find((p) => p.id === req.params.id);
    if (!lp) {
      res.status(404).json({ error: 'Landing page not found.' });
      return;
    }
    const body = req.body || {};
    if (body.productId) {
      const product = store.products.find((p) => p.id === body.productId);
      if (product) {
        lp.productId = product.id;
        lp.productName = product.name;
        lp.productImage = product.image;
        lp.productVisualKey = product.visualKey;
      }
    }
    if (body.title) lp.title = String(body.title).slice(0, 120);
    if (body.subtitle !== undefined) lp.subtitle = String(body.subtitle).slice(0, 260);
    if (body.slug) lp.slug = slugify(String(body.slug));
    if (body.status === 'Published' || body.status === 'Draft') lp.status = body.status;
    if (body.themeColor) lp.themeColor = String(body.themeColor).slice(0, 20);
    if (body.offerPrice) lp.offerPrice = Math.max(1, Number(body.offerPrice));
    if (body.originalPrice) lp.originalPrice = Math.max(1, Number(body.originalPrice));
    if (body.badgeText !== undefined) lp.badgeText = String(body.badgeText).slice(0, 40);
    if (body.guaranteeText !== undefined) lp.guaranteeText = String(body.guaranteeText).slice(0, 160);
    if (body.ctaText !== undefined) lp.ctaText = String(body.ctaText).slice(0, 60);
    if (Array.isArray(body.highlights)) {
      lp.highlights = body.highlights.map((h: unknown) => String(h).slice(0, 120)).filter(Boolean);
    }
    recordAudit(req.adminUser!.name, req.adminUser!.role, 'Updated landing page', `/offer/${lp.slug}`, getClientIp(req));
    saveStore(store);
    res.json({ landingPage: lp });
  });

  app.post('/api/admin/landing-pages/:id/duplicate', requireAdmin, (req: AuthenticatedRequest, res) => {
    const source = store.landingPages.find((p) => p.id === req.params.id);
    if (!source) {
      res.status(404).json({ error: 'Landing page not found.' });
      return;
    }
    const nextNum = Math.max(0, ...store.landingPages.map((lp) => lp.numericId)) + 1;
    const copy: LandingPage = {
      ...source,
      id: `lp-${crypto.randomUUID().slice(0, 8)}`,
      numericId: nextNum,
      title: `${source.title} (Copy)`,
      slug: `${source.slug}-copy-${nextNum}`,
      isDefault: false,
      status: 'Draft',
      views: 0,
      orders: 0,
      createdAt: new Date().toISOString(),
    };
    store.landingPages.unshift(copy);
    saveStore(store);
    res.status(201).json({ landingPage: copy });
  });

  app.delete('/api/admin/landing-pages/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const idx = store.landingPages.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Landing page not found.' });
      return;
    }
    const [removed] = store.landingPages.splice(idx, 1);
    recordAudit(req.adminUser!.name, req.adminUser!.role, 'Deleted landing page', `/offer/${removed.slug}`, getClientIp(req), 'warning');
    saveStore(store);
    res.json({ deletedId: removed.id });
  });

  // Orders Management
  app.patch('/api/admin/orders/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const validStatuses: OrderStatus[] = ['Pending', 'Calling', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'];
    if (validStatuses.includes(req.body?.status)) {
      order.status = req.body.status;
    }
    const validCouriers: CourierKey[] = [
      'shoppeebd_express',
      'pathao',
      'steadfast',
      'courierfast',
      'redx',
      'paperfly',
      'carrybee',
    ];
    if (validCouriers.includes(req.body?.courier)) {
      order.courier = req.body.courier;
      if (!order.trackingCode) {
        const prefix = req.body.courier === 'shoppeebd_express' ? 'EXP' : String(req.body.courier).slice(0, 3).toUpperCase();
        order.trackingCode = `${prefix}-${Math.floor(100000 + Math.random() * 899999)}`;
      }
    }
    recordAudit(req.adminUser!.name, req.adminUser!.role, `Updated order status to ${order.status}`, order.orderNo, getClientIp(req));
    saveStore(store);
    res.json({ order });
  });

  // Admin Pharmacy Prescriptions & Price Quotation
  app.patch('/api/admin/prescriptions/:id/quote', requireAdmin, (req: AuthenticatedRequest, res) => {
    const rx = (store.prescriptions || []).find((r) => r.id === req.params.id);
    if (!rx) {
      res.status(404).json({ error: 'Prescription request not found.' });
      return;
    }
    const rawItems = Array.isArray(req.body?.quoteItems) ? req.body.quoteItems : [];
    const quoteItems = rawItems
      .map((i: { name?: unknown; dosage?: unknown; qty?: unknown; unitPrice?: unknown }) => ({
        name: String(i.name || '').trim().slice(0, 120),
        dosage: String(i.dosage || 'As directed').trim().slice(0, 80),
        qty: Math.max(1, Math.min(100, Math.floor(Number(i.qty) || 1))),
        unitPrice: Math.max(1, Number(i.unitPrice) || 1),
      }))
      .filter((i: { name: string }) => i.name.length > 0);
    if (quoteItems.length === 0) {
      res.status(400).json({ error: 'Add at least one medicine line item to send a quotation.' });
      return;
    }
    const quoteDeliveryFee = Math.max(0, Number(req.body?.quoteDeliveryFee ?? 50));
    const quoteDiscount = Math.max(0, Number(req.body?.quoteDiscount ?? 0));
    const subtotal = quoteItems.reduce((s: number, i: { qty: number; unitPrice: number }) => s + i.qty * i.unitPrice, 0);
    rx.quoteItems = quoteItems;
    rx.quoteDeliveryFee = quoteDeliveryFee;
    rx.quoteDiscount = quoteDiscount;
    rx.quoteTotal = Math.max(0, subtotal + quoteDeliveryFee - quoteDiscount);
    rx.pharmacistNote = String(req.body?.pharmacistNote || 'Verified by ShoppeeBD licensed pharmacist.').slice(0, 300);
    rx.status = 'Quoted';
    rx.quotedAt = new Date().toISOString();
    recordAudit(req.adminUser!.name, req.adminUser!.role, `Sent Rx quotation (৳${rx.quoteTotal})`, rx.refNo, getClientIp(req), 'info');
    saveStore(store);
    res.json({ prescription: rx });
  });

  app.patch('/api/admin/prescriptions/:id/reject', requireAdmin, (req: AuthenticatedRequest, res) => {
    const rx = (store.prescriptions || []).find((r) => r.id === req.params.id);
    if (!rx) {
      res.status(404).json({ error: 'Prescription request not found.' });
      return;
    }
    rx.status = 'Rejected';
    rx.pharmacistNote = String(req.body?.pharmacistNote || 'Prescription image unclear or invalid. Please re-upload.').slice(0, 300);
    recordAudit(req.adminUser!.name, req.adminUser!.role, 'Rejected prescription request', rx.refNo, getClientIp(req), 'warning');
    saveStore(store);
    res.json({ prescription: rx });
  });

  // Admin Print Job Status Update
  app.patch('/api/admin/print-jobs/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const job = (store.printJobs || []).find((j) => j.id === req.params.id);
    if (!job) {
      res.status(404).json({ error: 'Print job not found.' });
      return;
    }
    const valid: PrintJob['status'][] = ['Pending', 'Printing', 'Ready', 'Delivered'];
    if (valid.includes(req.body?.status)) {
      job.status = req.body.status;
    }
    recordAudit(req.adminUser!.name, req.adminUser!.role, `Updated print job to ${job.status}`, job.jobNo, getClientIp(req));
    saveStore(store);
    res.json({ printJob: job });
  });

  // Products CRUD (Full Description, Photo Upload, Delivery Days, Non-Refundable, Swatches)
  app.post('/api/admin/products', requireAdmin, (req: AuthenticatedRequest, res) => {
    const body = req.body || {};
    const name = String(body.name || '').trim().slice(0, 120);
    const price = Math.max(1, Number(body.price || 0));
    if (!name || !price) {
      res.status(400).json({ error: 'Product name and price are required.' });
      return;
    }
    const rawImage = String(body.image || '');
    if (!isSafeImageDataUrlOrPath(rawImage)) {
      res.status(400).json({ error: 'Main photo must be a valid JPG, PNG, WebP upload or URL.' });
      return;
    }
    const rawGallery: string[] = Array.isArray(body.gallery)
      ? body.gallery.map((g: unknown) => String(g || '')).filter((g: string) => g && isSafeImageDataUrlOrPath(g)).slice(0, 6)
      : [];
    const finalImage = rawImage || rawGallery[0] || '';
    const finalGallery = rawGallery.length > 0 ? rawGallery : finalImage ? [finalImage] : [];

    const businessId = String(body.businessId || 'grocery').slice(0, 40);
    const matchedBiz = store.businesses.find((b) => b.id === businessId) || store.businesses[0];
    const visualDefaultMap: Record<string, string> = {
      grocery: '',
      pharmacy: 'medicine_otc',
      restaurant: 'biryani',
      electronics: 'earbuds',
      cosmetics: 'serum',
      household: 'household',
      photocopy: 'photocopy',
      fashion: 'panjabi',
      books: 'book',
      sports: 'fitness',
    };
    const origPrice = body.originalPrice ? Math.max(price, Number(body.originalPrice)) : undefined;
    const discountPercent = origPrice && origPrice > price ? Math.round(((origPrice - price) / origPrice) * 100) : undefined;
    const colors = Array.isArray(body.colors)
      ? body.colors.map((c: unknown) => String(c).trim()).filter(Boolean).slice(0, 10)
      : undefined;
    const sizes = Array.isArray(body.sizes)
      ? body.sizes.map((s: unknown) => String(s).trim()).filter(Boolean).slice(0, 10)
      : undefined;

    const prod: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      sku: String(body.sku || `SB-${Math.floor(1000 + Math.random() * 8999)}`).slice(0, 30),
      name,
      businessId: matchedBiz.id,
      businessName: matchedBiz.name,
      category: String(body.category || 'Honey').slice(0, 40),
      brand: String(body.brand || 'ShoppeeBD').slice(0, 50),
      price,
      originalPrice: origPrice,
      discountPercent,
      unit: String(body.unit || 'Standard').slice(0, 30),
      stock: Math.max(0, Number(body.stock ?? 50)),
      lowStockThreshold: 15,
      image: finalImage,
      gallery: finalGallery,
      visualKey: body.visualKey ? String(body.visualKey) : visualDefaultMap[matchedBiz.id] || 'default',
      shortDesc: String(body.shortDesc || 'Verified product available across Bangladesh via ShoppeeBD.').slice(0, 220),
      description: String(body.description || 'Quality-checked product fulfilled nationwide with Cash on Delivery and AI call confirmation.').slice(0, 2500),
      origin: String(body.origin || 'ShoppeeBD Verified').slice(0, 80),
      deliveryTimeText: String(body.deliveryTimeText || (matchedBiz.instantDelivery ? matchedBiz.instantEta || '30–60 min Express' : '2–4 Days Nationwide')).slice(0, 80),
      nonRefundable: Boolean(body.nonRefundable),
      returnPolicyText: String(
        body.returnPolicyText ||
          (body.nonRefundable
            ? 'Non-refundable item (hygiene / custom / perishable safety policy).'
            : '7-day easy return & exchange with unbroken seal.'),
      ).slice(0, 160),
      instantDelivery: Boolean(body.instantDelivery ?? matchedBiz.instantDelivery),
      instantEta: body.instantEta ? String(body.instantEta).slice(0, 40) : matchedBiz.instantEta,
      prescriptionRequired: Boolean(body.prescriptionRequired),
      colors,
      sizes,
      fabric: body.fabric ? String(body.fabric).trim().slice(0, 60) : undefined,
      rating: 4.9,
      reviewCount: 0,
      featured: Boolean(body.featured),
      offerZone: Boolean(body.offerZone),
      certified: true,
      flags: body.offerZone ? ['Offered Items', 'New Arrival'] : ['New Arrival'],
      variants: [{ label: String(body.unit || 'Standard'), price, originalPrice: origPrice }],
    };
    store.products.unshift(prod);
    recordAudit(req.adminUser!.name, req.adminUser!.role, 'Added product', prod.name, getClientIp(req));
    saveStore(store);
    res.status(201).json({ product: prod });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const prod = store.products.find((p) => p.id === req.params.id);
    if (!prod) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const body = req.body || {};
    if (body.name) prod.name = String(body.name).trim().slice(0, 120);
    if (body.businessId) {
      const biz = store.businesses.find((b) => b.id === body.businessId);
      if (biz) {
        prod.businessId = biz.id;
        prod.businessName = biz.name;
      }
    }
    if (body.category) prod.category = String(body.category).trim().slice(0, 40);
    if (body.brand) prod.brand = String(body.brand).trim().slice(0, 50);
    if (body.unit) prod.unit = String(body.unit).trim().slice(0, 30);
    if (body.origin !== undefined) prod.origin = String(body.origin).trim().slice(0, 80);
    if (body.price !== undefined) prod.price = Math.max(1, Number(body.price));
    if (body.originalPrice !== undefined) {
      const op = Number(body.originalPrice);
      prod.originalPrice = op > prod.price ? op : undefined;
      prod.discountPercent = prod.originalPrice ? Math.round(((prod.originalPrice - prod.price) / prod.originalPrice) * 100) : undefined;
    }
    if (body.stock !== undefined) prod.stock = Math.max(0, Number(body.stock));
    if (body.shortDesc !== undefined) prod.shortDesc = String(body.shortDesc).trim().slice(0, 220);
    if (body.description !== undefined) prod.description = String(body.description).trim().slice(0, 2500);
    if (body.deliveryTimeText !== undefined) prod.deliveryTimeText = String(body.deliveryTimeText).trim().slice(0, 80);
    if (body.nonRefundable !== undefined) prod.nonRefundable = Boolean(body.nonRefundable);
    if (body.returnPolicyText !== undefined) prod.returnPolicyText = String(body.returnPolicyText).trim().slice(0, 160);
    if (body.instantDelivery !== undefined) prod.instantDelivery = Boolean(body.instantDelivery);
    if (body.instantEta !== undefined) prod.instantEta = String(body.instantEta).trim().slice(0, 40);
    if (body.prescriptionRequired !== undefined) prod.prescriptionRequired = Boolean(body.prescriptionRequired);
    if (body.offerZone !== undefined) prod.offerZone = Boolean(body.offerZone);
    if (body.featured !== undefined) prod.featured = Boolean(body.featured);
    if (body.fabric !== undefined) prod.fabric = String(body.fabric).trim().slice(0, 60) || undefined;
    if (Array.isArray(body.colors)) {
      prod.colors = body.colors.map((c: unknown) => String(c).trim()).filter(Boolean).slice(0, 10);
    }
    if (Array.isArray(body.sizes)) {
      prod.sizes = body.sizes.map((s: unknown) => String(s).trim()).filter(Boolean).slice(0, 10);
    }
    if (body.image !== undefined) {
      const img = String(body.image);
      if (!isSafeImageDataUrlOrPath(img)) {
        res.status(400).json({ error: 'Invalid image format.' });
        return;
      }
      prod.image = img;
    }
    if (Array.isArray(body.gallery)) {
      prod.gallery = body.gallery.map((g: unknown) => String(g || '')).filter((g: string) => g && isSafeImageDataUrlOrPath(g)).slice(0, 6);
    }
    if (prod.variants.length <= 1) {
      prod.variants = [{ label: prod.unit, price: prod.price, originalPrice: prod.originalPrice }];
    }
    recordAudit(req.adminUser!.name, req.adminUser!.role, 'Updated product details', prod.name, getClientIp(req));
    saveStore(store);
    res.json({ product: prod });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const [removed] = store.products.splice(idx, 1);
    recordAudit(req.adminUser!.name, req.adminUser!.role, 'Deleted product', removed.name, getClientIp(req), 'warning');
    saveStore(store);
    res.json({ deletedId: removed.id });
  });

  // Coupons, Blocked Customers, Incomplete, Integrations, Security Layers
  app.post('/api/admin/coupons', requireAdmin, (req: AuthenticatedRequest, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase().slice(0, 20);
    if (!code) {
      res.status(400).json({ error: 'Coupon code is required.' });
      return;
    }
    const coupon = {
      id: `cpn-${crypto.randomUUID().slice(0, 8)}`,
      code,
      type: (req.body?.type === 'percent' ? 'percent' : 'fixed') as 'percent' | 'fixed',
      value: Math.max(1, Number(req.body?.value || 50)),
      minOrder: Math.max(0, Number(req.body?.minOrder || 500)),
      usedCount: 0,
      maxUses: Math.max(1, Number(req.body?.maxUses || 100)),
      active: true,
      expiresAt: String(req.body?.expiresAt || '2027-06-30'),
    };
    store.coupons.unshift(coupon);
    recordAudit(req.adminUser!.name, req.adminUser!.role, 'Created coupon', code, getClientIp(req));
    saveStore(store);
    res.status(201).json({ coupon });
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    store.coupons = store.coupons.filter((c) => c.id !== req.params.id);
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/admin/blocked', requireAdmin, (req: AuthenticatedRequest, res) => {
    const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(0, 15);
    const name = String(req.body?.name || 'Flagged Customer').slice(0, 80);
    const reason = String(req.body?.reason || 'Manual risk block').slice(0, 200);
    if (phone.length < 10) {
      res.status(400).json({ error: 'Valid phone number required.' });
      return;
    }
    if (!store.blockedCustomers.some((b) => b.phone === phone)) {
      store.blockedCustomers.unshift({
        id: `blk-${crypto.randomUUID().slice(0, 8)}`,
        phone,
        name,
        reason,
        blockedBy: req.adminUser!.name,
        blockedAt: new Date().toISOString(),
      });
      recordAudit(req.adminUser!.name, req.adminUser!.role, 'Blocked customer', phone, getClientIp(req), 'warning');
      saveStore(store);
    }
    res.json({ blockedCustomers: store.blockedCustomers });
  });

  app.delete('/api/admin/blocked/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    store.blockedCustomers = store.blockedCustomers.filter((b) => b.id !== req.params.id);
    recordAudit(req.adminUser!.name, req.adminUser!.role, 'Unblocked customer', req.params.id, getClientIp(req));
    saveStore(store);
    res.json({ ok: true });
  });

  app.patch('/api/admin/incomplete/:id', requireAdmin, (req, res) => {
    const entry = store.incompleteCheckouts.find((c) => c.id === req.params.id);
    if (!entry) {
      res.status(404).json({ error: 'Entry not found.' });
      return;
    }
    if (['Open', 'Recovered', 'Dismissed'].includes(req.body?.status)) {
      entry.status = req.body.status;
    }
    saveStore(store);
    res.json({ checkout: entry });
  });

  app.patch('/api/admin/integrations/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const item = store.integrations.find((i) => i.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Integration not found.' });
      return;
    }
    item.connected = Boolean(req.body?.connected);
    item.lastSyncedAt = item.connected ? new Date().toISOString() : undefined;
    item.endpointLabel = item.connected ? 'Connected' : 'Disconnected';
    recordAudit(
      req.adminUser!.name,
      req.adminUser!.role,
      `${item.connected ? 'Connected' : 'Disconnected'} integration`,
      item.name,
      getClientIp(req),
    );
    saveStore(store);
    res.json({ integration: item });
  });

  app.patch('/api/admin/security/layers/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const layer = store.securityLayers.find((l) => l.id === req.params.id);
    if (!layer) {
      res.status(404).json({ error: 'Security layer not found.' });
      return;
    }
    layer.enabled = Boolean(req.body?.enabled);
    layer.statusLabel = layer.enabled ? 'Enforced' : 'Paused';
    recordAudit(
      req.adminUser!.name,
      req.adminUser!.role,
      `${layer.enabled ? 'Enabled' : 'Paused'} protection layer ${layer.layerNumber}`,
      layer.name,
      getClientIp(req),
      layer.enabled ? 'info' : 'warning',
    );
    saveStore(store);
    res.json({ securityLayers: store.securityLayers });
  });

  // ===========================================================================
  // VITE / STATIC SERVING
  // ===========================================================================
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShoppeeBD server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
