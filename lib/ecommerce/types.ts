export type SellerType = 'finderb' | 'third_party';
export type ProductStatus = 'active' | 'pending' | 'rejected' | 'suspended' | 'draft';
export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'return_requested';

export type CategoryAttribute = {
  id: string;
  name: string;
  type: 'select' | 'text' | 'number';
  values?: string[];
  variant?: boolean;
};

export type EcommerceCategory = {
  slug: string;
  name: string;
  description: string;
  image: string;
  accent: string;
  subcategories: { slug: string; name: string }[];
  attributes: CategoryAttribute[];
  enabled: boolean;
};

export type EcommerceSeller = {
  id: string;
  slug: string;
  name: string;
  businessName: string;
  type: SellerType;
  verified: boolean;
  city: string;
  rating: number;
  reviewCount: number;
  gstin?: string;
  kycStatus: 'verified' | 'pending' | 'rejected';
  accountStatus: 'active' | 'pending' | 'suspended';
  email: string;
  phone: string;
  joinedOn: string;
};

export type ProductVariant = {
  id: string;
  sku: string;
  label: string;
  attributes: Record<string, string>;
  mrp: number;
  price: number;
  stock: number;
};

export type LabReport = {
  batchId: string;
  testedOn: string;
  lab: string;
  status: 'passed' | 'review';
  parameters: { name: string; result: string; limit: string }[];
};

export type FoodInfo = {
  ingredients: string;
  nutrition: { label: string; value: string }[];
  batch: string;
  packedOn: string;
  bestBefore: string;
  fssai: string;
  labReports?: LabReport[];
};

export type ProductReview = {
  id: string;
  name: string;
  city: string;
  rating: number;
  title: string;
  body: string;
  date: string;
  verified: boolean;
};

export type EcommerceProduct = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  sellerId: string;
  categorySlug: string;
  subcategorySlug: string;
  shortDescription: string;
  description: string;
  images: string[];
  rating: number;
  reviewCount: number;
  badges: string[];
  variants: ProductVariant[];
  specs: { label: string; value: string }[];
  returnPolicy: string;
  deliveryDays: [number, number];
  food?: FoodInfo;
  reviews: ProductReview[];
  status: ProductStatus;
  ownedByFinderB: boolean;
  tags: string[];
};

export type CartItem = {
  productId: string;
  variantId: string;
  quantity: number;
  savedForLater?: boolean;
};

export type Address = {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  type: 'home' | 'work';
  isDefault?: boolean;
};

export type SubOrder = {
  id: string;
  sellerId: string;
  status: OrderStatus;
  items: { productId: string; variantId: string; quantity: number; price: number }[];
  shipping: number;
  tracking: { label: string; at: string; done: boolean }[];
};

export type ParentOrder = {
  id: string;
  placedAt: string;
  addressId: string;
  payment: 'razorpay_demo' | 'cod_demo';
  paymentStatus: 'paid_demo' | 'pending_demo';
  coupon?: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  suborders: SubOrder[];
};

export type PincodeEstimate = {
  pincode: string;
  city: string;
  eta: string;
  cod: boolean;
};
