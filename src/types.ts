export type OrderStatus =
  | 'Pending'
  | 'Calling'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export type CallStatus =
  | 'Confirmed'
  | 'Cancelled'
  | 'Waiting'
  | 'Calling'
  | 'Not Answered'
  | 'No Result'
  | 'Failed';

export type CourierKey =
  | 'shoppeebd_express'
  | 'pathao'
  | 'steadfast'
  | 'courierfast'
  | 'redx'
  | 'paperfly'
  | 'carrybee';

export type ProductFlag =
  | 'Best Selling'
  | 'New Arrival'
  | 'Offered Items'
  | 'Certified';

export interface BusinessVertical {
  id: string;
  name: string;
  shortLabel: string;
  slug: string;
  tagline: string;
  description: string;
  accent: string;
  softBg: string;
  iconKey: string;
  storeCount: number;
  featured: boolean;
  instantDelivery?: boolean;
  instantEta?: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  businessId: string;
  tagline: string;
  accent: string;
  logoText: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  businessId: string;
  description: string;
  iconKey: string;
  productCount: number;
  featured: boolean;
}

export interface ProductReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
  verified: boolean;
  createdAt: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  business: string;
  rating: number;
  quote: string;
  initials: string;
  avatarColor: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  banglaName?: string;
  businessId: string;
  businessName: string;
  category: string;
  brand: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  unit: string;
  stock: number;
  lowStockThreshold: number;
  image: string;
  gallery?: string[];
  visualKey?: string;
  shortDesc: string;
  description: string;
  origin: string;
  rating: number;
  reviewCount: number;
  featured: boolean;
  offerZone: boolean;
  certified: boolean;
  instantDelivery?: boolean;
  instantEta?: string;
  prescriptionRequired?: boolean;
  deliveryTimeText?: string;
  nonRefundable?: boolean;
  returnPolicyText?: string;
  colors?: string[];
  sizes?: string[];
  fabric?: string;
  flags?: ProductFlag[];
  keyFeatures?: string[];
  benefits?: string[];
  usageGuide?: { purpose: string; usage: string }[];
  storageNotes?: string[];
  reviews?: ProductReview[];
  variants: { label: string; price: number; originalPrice?: number }[];
}

export interface CustomerSessionUser {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  createdAt: string;
}

export interface CustomerAccount extends CustomerSessionUser {
  salt: string;
  passwordHash: string;
}

export interface PrintJob {
  id: string;
  jobNo: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  jobType: 'Document Print' | 'Photocopy' | 'Photo Print' | 'Thesis Binding';
  paperSize: 'A4' | 'A3' | '4R Photo' | '5R Photo' | 'A4 Glossy';
  printMode: 'bw-single' | 'bw-double' | 'color-single' | 'color-double' | 'photo-gloss';
  pages: number;
  copies: number;
  binding: 'none' | 'spiral' | 'hardcover';
  notes?: string;
  fileName: string;
  fileMime: string;
  fileDataUrl: string;
  estimatedTotal: number;
  status: 'Pending' | 'Printing' | 'Ready' | 'Delivered';
  orderNo?: string;
  createdAt: string;
}

export type TelecomOperator = 'Grameenphone' | 'Robi' | 'Airtel' | 'Banglalink' | 'Teletalk';

export interface MobileRecharge {
  id: string;
  trxId: string;
  phone: string;
  operator: TelecomOperator;
  connectionType: 'Prepaid' | 'Postpaid';
  packType: 'Flexiload' | 'Data Pack' | 'Minute & Combo';
  packTitle: string;
  amount: number;
  paymentMethod: 'bKash' | 'Nagad' | 'Rocket' | 'Card';
  status: 'Completed' | 'Processing';
  createdAt: string;
}

export interface PrescriptionQuoteItem {
  name: string;
  dosage: string;
  qty: number;
  unitPrice: number;
}

export interface PrescriptionRequest {
  id: string;
  refNo: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  notes?: string;
  fileName: string;
  imageDataUrl: string;
  requestedProductId?: string;
  requestedProductName?: string;
  status: 'Pending Review' | 'Quoted' | 'Approved' | 'Rejected';
  quoteItems: PrescriptionQuoteItem[];
  quoteDeliveryFee: number;
  quoteDiscount: number;
  quoteTotal: number;
  pharmacistNote?: string;
  orderNo?: string;
  createdAt: string;
  quotedAt?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  variant: string;
  price: number;
  qty: number;
  image: string;
  visualKey?: string;
}

export interface Order {
  id: string;
  orderNo: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  note?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  total: number;
  couponCode?: string;
  paymentMethod: 'COD' | 'bKash' | 'Nagad' | 'Card';
  source: 'Storefront' | 'Landing Page' | 'POS' | 'AI Chat';
  landingSlug?: string;
  status: OrderStatus;
  deliveryMode?: 'instant' | 'standard';
  courier?: CourierKey;
  trackingCode?: string;
  prescriptionId?: string;
  fraudRate?: number;
  createdAt: string;
}

export interface CallTranscriptLine {
  speaker: 'agent' | 'customer';
  text: string;
  translation?: string;
}

export interface CallRecord {
  id: string;
  orderId: string;
  orderNo: string;
  customerName: string;
  phone: string;
  orderTotal: number;
  orderStatus: OrderStatus;
  callStatus: CallStatus;
  attempts: number;
  maxAttempts: number;
  durationSec: number;
  language: 'Bangla' | 'English';
  lastAttemptAt: string;
  nextAttemptAt?: string;
  summary: string;
  transcript: CallTranscriptLine[];
}

export interface CallingSettings {
  autoCallEnabled: boolean;
  autoQueueActive: boolean;
  liveSyncActive: boolean;
  callingWindowStart: string;
  callingWindowEnd: string;
  timezone: string;
  maxRetries: number;
  retryDelayMin: number;
  defaultLanguage: 'Bangla' | 'English';
  voiceName: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  agentName: string;
  openingScript: string;
}

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'ai' | 'staff';
  text: string;
  timestamp: string;
}

export interface ChatThread {
  id: string;
  customerName: string;
  phone: string;
  initials: string;
  avatarColor: string;
  online: boolean;
  unreadCount: number;
  aiEnabled: boolean;
  handledByStaff: boolean;
  lastActiveAt: string;
  createdAt: string;
  messages: ChatMessage[];
}

export interface CourierMetric {
  key: CourierKey;
  name: string;
  tagline: string;
  accent: string;
  total: number;
  success: number;
  cancel: number;
  rate: number;
}

export interface FraudCheckRecord {
  id: string;
  phone: string;
  customerName: string;
  orderNo?: string;
  totalParcels: number;
  delivered: number;
  cancelled: number;
  deliveryRate: number;
  fraudReports: number;
  steadfastVolume: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  couriers: CourierMetric[];
  behaviorSignals: {
    velocityOrders24h: number;
    duplicateAddresses: number;
    ipMatches: number;
    abandonedCheckouts: number;
    deviceFingerprint: string;
    lastIp: string;
    notes: string;
  };
  checkedAt: string;
}

export interface LandingPage {
  id: string;
  numericId: number;
  productId: string;
  productName: string;
  productImage: string;
  productVisualKey?: string;
  title: string;
  subtitle: string;
  slug: string;
  isDefault: boolean;
  status: 'Published' | 'Draft';
  themeColor: string;
  offerPrice: number;
  originalPrice: number;
  badgeText: string;
  guaranteeText: string;
  highlights: string[];
  ctaText: string;
  views: number;
  orders: number;
  createdAt: string;
}

export interface IncompleteCheckout {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  itemsSummary: string;
  estimatedTotal: number;
  source: string;
  status: 'Open' | 'Recovered' | 'Dismissed';
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  usedCount: number;
  maxUses: number;
  active: boolean;
  expiresAt: string;
}

export interface BlockedCustomer {
  id: string;
  phone: string;
  name: string;
  reason: string;
  blockedBy: string;
  blockedAt: string;
}

export interface IntegrationItem {
  id: string;
  name: string;
  category: 'Courier' | 'Payment' | 'Messaging' | 'Analytics' | 'Voice';
  description: string;
  connected: boolean;
  endpointLabel: string;
  lastSyncedAt?: string;
}

export interface SecurityLayer {
  id: string;
  layerNumber: number;
  name: string;
  description: string;
  enabled: boolean;
  statusLabel: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  role: string;
  action: string;
  target: string;
  ip: string;
  severity: 'info' | 'warning' | 'critical';
  timestamp: string;
}

export interface AdminUser {
  email: string;
  name: string;
  role: 'Super Admin' | 'Operations' | 'Support';
}

export interface StoreSnapshot {
  schemaVersion?: number;
  businesses: BusinessVertical[];
  brands: Brand[];
  testimonials: Testimonial[];
  products: Product[];
  categories: Category[];
  orders: Order[];
  calls: CallRecord[];
  callingSettings: CallingSettings;
  chats: ChatThread[];
  fraudHistory: FraudCheckRecord[];
  landingPages: LandingPage[];
  incompleteCheckouts: IncompleteCheckout[];
  coupons: Coupon[];
  blockedCustomers: BlockedCustomer[];
  integrations: IntegrationItem[];
  securityLayers: SecurityLayer[];
  auditLogs: AuditLog[];
  dailyFraudChecks: number;
  dailyFraudLimit: number;
  prescriptions?: PrescriptionRequest[];
  customers?: CustomerAccount[];
  printJobs?: PrintJob[];
  recharges?: MobileRecharge[];
}
