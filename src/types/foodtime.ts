export type OrderStatus =
  | 'received'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'delivered'
  | 'rejected';

export type DeliveryMethod = 'pickup' | 'delivery';

export type FoodCategory =
  | 'CHIFA'
  | 'CALDOS'
  | 'POLLOS Y PARRILLAS'
  | 'PLATOS CRIOLLOS';

export interface MenuItem {
  id: string;
  name: string;
  category: FoodCategory;
  shortDescription: string;
  fullDescription: string;
  price: number;
  prepMinutes: number;
  image?: string;
  artworkKey?: string;
  ingredients: string[];
  popular?: boolean;
  calories?: string;
  spicyLevel?: 'Suave' | 'Medio' | 'Intenso' | 'Sin picante';
}

export interface PromoOffer {
  id: string;
  title: string;
  subtitle: string;
  servings: string;
  description: string;
  originalPrice: number;
  promoPrice: number;
  discountPercent: number;
  discountLabel: string;
  rating: string;
  reviewsLabel: string;
  prepMinutes: number;
  image: string;
  includedItems: string[];
}

export interface CartItem {
  itemId: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  prepMinutes: number;
  image?: string;
  artworkKey?: string;
  notes?: string;
  isPromo?: boolean;
}

export interface OrderHistoryEvent {
  status: OrderStatus;
  timestamp: number;
  note?: string;
}

export interface Order {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string;
  deliveryReference?: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  estimatedMinutes: number;
  prepStartedAt: number | null;
  prepTargetAt: number | null;
  createdAt: number;
  updatedAt: number;
  lastTimeChangeByAdminAt: number | null;
  rejectionReason?: string;
  history: OrderHistoryEvent[];
}

export interface OrderSSEPayload {
  type: 'init' | 'order_created' | 'order_updated' | 'orders_cleared';
  orders?: Order[];
  order?: Order;
  meta?: {
    statusChanged?: boolean;
    timeChanged?: boolean;
    previousStatus?: OrderStatus;
    previousMinutes?: number;
  };
}

export interface DemoUser {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: 'customer' | 'admin';
  defaultAddress?: string;
  isDemoAuth: true;
}

export interface AppNotification {
  id: string;
  orderCode: string;
  title: string;
  message: string;
  tone: 'orange' | 'emerald' | 'amber' | 'rose' | 'zinc';
  status?: OrderStatus | 'time_update';
  createdAt: number;
}
