export interface CategoryType {
  id: string;
  name: string;
  description: string;
  image: string;
  icon: string;
}

export interface ProductType {
  id: string;
  code: string;
  name: string;
  slug?: string;
  weight: string;
  mrp?: number;
  price: number;
  category: string;
  description: string;
  stock: number;
  isAvailable?: boolean;
  image: string;
  rating: number;
  isPopular?: boolean;
  variants?: { weight: string; price: number }[];
}

export interface OrderItemType {
  productId: string;
  name: string;
  image?: string;
  weight: string;
  price: number;
  quantity: number;
}

export interface OrderType {
  id: string;
  _id?: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  landmark?: string;
  pincode?: string;
  city?: string;
  district?: string;
  state?: string;
  coordinates?: {
    lat: number;
    lng: number;
    precision?: 'area' | 'map-search' | 'gps';
    accuracyMeters?: number;
  };
  items: OrderItemType[];
  subtotal?: number;
  deliveryFee?: number;
  convenienceFee?: number;
  couponCode?: string | null;
  discountAmount?: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus?: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  refundStatus?: 'None' | 'Pending' | 'Processed' | 'Failed';
  refundedAmount?: number;
  razorpayPaymentId?: string;
  status: 'Pending' | 'Awaiting Payment' | 'Confirmed' | 'Payment Failed' | 'Cancelled';
  createdAt: string;
  isLocked?: boolean;
  failureReason?: string;
  deliveryMode?: 'BIKE' | 'BUS' | 'TRAVELS' | string;
  followUpStatus?: string;
  followUpNotes?: string;
}

export interface UserType {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'Customer' | 'Admin';
  totalOrders: number;
  totalSpent: number;
  joinedDate: string;
  address: string;
  orderHistory?: {
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    totalAmount: number;
    createdAt: string;
    items: OrderItemType[];
  }[];
}
