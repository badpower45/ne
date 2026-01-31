// Types for POS System

export type UserRole = 'owner' | 'cashier' | 'kitchen';

export interface User {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  fullName: string;
  isActive: boolean;
  createdAt: Date;
  phone?: string;
  salary?: number;
  isSessionActive?: boolean; // NEW: To track active login sessions
}

// Attendance System
export interface Attendance {
  id: string;
  userId: string;
  userName: string;
  checkIn: Date;
  checkOut?: Date;
  date: string; // YYYY-MM-DD format
  status: 'present' | 'absent' | 'late' | 'half-day';
  notes?: string;
  workHours?: number;
}

export interface RawMaterial {
  id: string;
  name: string;
  unit: string; // g, ml, piece
  unitCost: number; // cost per unit
  currentStock: number; // Restaurant Stock (Internal)
  externalStock?: number; // Warehouse Stock (External) - NEW
  minStock: number;
  targetStock: number;
  category?: string;
}

export interface StockRequest {
  id: string;
  materialId: string;
  materialName: string;
  quantity: number;
  unit: string;
  status: 'pending' | 'approved' | 'rejected';
  requesterName: string;
  requestDate: Date;
  approvedDate?: Date;
  notes?: string;
}

export interface RecipeItem {
  materialId: string;
  materialName: string;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode?: string;
  cost: number; // total cost from recipe
  price: number; // selling price
  profit: number; // price - cost
  recipe: RecipeItem[];
  imageUrl?: string;
  category?: string;
  isActive: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
  totalCost: number;
  totalPrice: number;
  totalProfit: number;
  totalProfitRaw?: number; 
}

export type OrderStatus = 'pending' | 'preparing' | 'completed' | 'cancelled';
export type OrderType = 'dine-in' | 'takeaway' | 'delivery';

export interface Sale {
  id: string;
  items: CartItem[];
  subtotal: number;
  totalCost: number;
  totalProfit: number;
  paymentMethod: 'cash' | 'card';
  timestamp: Date;
  cashierId?: string;
  cashierName?: string;
  status: OrderStatus;
  
  // Order Details
  orderType: OrderType;
  orderNumber?: number;
  shiftId?: string;

  // Customer / Delivery Details
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string; // For Delivery
  customerBackupPhone?: string; // For Delivery
  deliveryFee?: number;
}

// Customer / Loyalty System
export interface Customer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  backupPhone?: string;
  totalPoints: number;
  totalSpent: number;
  lastVisit: Date;
  visitCount: number;
}

// Waste/Spoilage System
export interface Waste {
  id: string;
  materialId?: string;
  materialName?: string;
  productId?: string; // NEW
  productName?: string; // NEW
  quantity: number;
  unit: string;
  unitCost: number;
  totalLoss: number;
  reason: string;
  reportedBy: string;
  reportedById: string;
  timestamp: Date;
  date: string; // YYYY-MM-DD
  type: 'raw' | 'product'; // NEW
}

export interface DashboardStats {
  todaySales: number;
  todayProfit: number;
  todayOrders: number;
  lowStockItems: RawMaterial[];
  purchaseSuggestions: PurchaseSuggestion[];
  todayWaste: number;
  presentEmployees: number;
  totalEmployees: number;
  paymentMethods?: {
    cash: number;
    card: number;
  };
}

export interface PurchaseSuggestion {
  material: RawMaterial;
  neededQuantity: number;
  estimatedCost: number;
}

export interface SystemSettings {
  storeName: string;
  storeLogo?: string;
  receiptMessage: string;
  taxRate: number;
  deliveryFee: number; // NEW
  currency: string;
  printerName?: string;
  workStartTime: string; // HH:MM
  workEndTime: string; // HH:MM
  lateThreshold: number; // minutes
  loyaltyPointsPerCurrency?: number; // NEW: النقاط المكتسبة لكل جنيه (افتراضياً 1)
}