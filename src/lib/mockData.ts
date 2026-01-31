import { Product, RawMaterial, User, SystemSettings, Customer } from '../types';

export const rawMaterials: RawMaterial[] = [
  // Ingredients (مكونات)
  { id: 'mat-1', name: 'صوص شوكولاتة', unit: 'g', unitCost: 0.5, currentStock: 2500, externalStock: 10000, minStock: 500, targetStock: 3000, category: 'مكونات' },
  { id: 'mat-3', name: 'سيفن اب', unit: 'ml', unitCost: 0.05, currentStock: 5000, externalStock: 20000, minStock: 1000, targetStock: 10000, category: 'مشروبات' },
  { id: 'mat-4', name: 'ثلج', unit: 'g', unitCost: 0.01, currentStock: 10000, externalStock: 50000, minStock: 2000, targetStock: 15000, category: 'مكونات' },
  { id: 'mat-6', name: 'بن اسبريسو', unit: 'g', unitCost: 0.8, currentStock: 3000, externalStock: 15000, minStock: 500, targetStock: 5000, category: 'مكونات' },
  { id: 'mat-7', name: 'حليب كامل الدسم', unit: 'ml', unitCost: 0.03, currentStock: 8000, externalStock: 30000, minStock: 2000, targetStock: 10000, category: 'مكونات' },
  { id: 'mat-8', name: 'شراب سكر', unit: 'ml', unitCost: 0.02, currentStock: 2000, externalStock: 10000, minStock: 500, targetStock: 3000, category: 'مكونات' },
  { id: 'mat-9', name: 'لحم برجر', unit: 'piece', unitCost: 25, currentStock: 40, externalStock: 200, minStock: 20, targetStock: 100, category: 'مأكولات' },
  { id: 'mat-10', name: 'خبز برجر', unit: 'piece', unitCost: 5, currentStock: 45, externalStock: 250, minStock: 20, targetStock: 100, category: 'مأكولات' },
  { id: 'mat-11', name: 'جبنة شيدر', unit: 'piece', unitCost: 4, currentStock: 80, minStock: 30, targetStock: 150, category: 'مكونات' },
  { id: 'mat-12', name: 'بطاطس مجمدة', unit: 'g', unitCost: 0.06, currentStock: 5000, minStock: 1000, targetStock: 8000, category: 'مأكولات' },
  { id: 'mat-13', name: 'برتقال طازج', unit: 'kg', unitCost: 15, currentStock: 20, minStock: 5, targetStock: 30, category: 'فواكه' },

  // Supplies (مستلزمات)
  { id: 'mat-2', name: 'كوب بلاستيك', unit: 'piece', unitCost: 1.5, currentStock: 150, minStock: 50, targetStock: 500, category: 'مستلزمات' },
  { id: 'mat-5', name: 'شفاطة', unit: 'piece', unitCost: 0.2, currentStock: 300, minStock: 100, targetStock: 1000, category: 'مستلزمات' },
  { id: 'mat-14', name: 'علبة برجر', unit: 'piece', unitCost: 2, currentStock: 80, minStock: 30, targetStock: 200, category: 'مستلزمات' },
  { id: 'mat-15', name: 'كوب قهوة ورقي', unit: 'piece', unitCost: 2, currentStock: 200, minStock: 50, targetStock: 500, category: 'مستلزمات' },
];

export const products: Product[] = [
  {
    id: 'prod-1',
    name: 'بلو بيري صودا',
    sku: 'SODA-001',
    cost: 13.7,
    price: 45,
    profit: 31.3,
    category: 'مشروبات باردة',
    isActive: true,
    imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxibHVlYmVycnklMjBzb2RhJTIwZHJpbmt8ZW58MXx8fHwxNzY3Mzg2OTY2fDA&ixlib=rb-4.1.0&q=80&w=1080',
    recipe: [
      { materialId: 'mat-1', materialName: 'صوص شوكولاتة', quantity: 20, unit: 'g', unitCost: 0.5, totalCost: 10 },
      { materialId: 'mat-3', materialName: 'سيفن اب', quantity: 200, unit: 'ml', unitCost: 0.05, totalCost: 10 }, // Adjusted mock cost
      { materialId: 'mat-4', materialName: 'ثلج', quantity: 100, unit: 'g', unitCost: 0.01, totalCost: 1 },
      { materialId: 'mat-2', materialName: 'كوب بلاستيك', quantity: 1, unit: 'piece', unitCost: 1.5, totalCost: 1.5 },
      { materialId: 'mat-5', materialName: 'شفاطة', quantity: 1, unit: 'piece', unitCost: 0.2, totalCost: 0.2 },
    ],
  },
  {
    id: 'prod-2',
    name: 'عصير برتقال',
    sku: 'JUICE-001',
    cost: 10,
    price: 35,
    profit: 25,
    category: 'عصائر',
    isActive: true,
    imageUrl: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxvcmFuZ2UlMjBqdWljZXxlbnwxfHx8fDE3NjczODY5NjV8MA&ixlib=rb-4.1.0&q=80&w=1080',
    recipe: [
      { materialId: 'mat-13', materialName: 'برتقال طازج', quantity: 0.5, unit: 'kg', unitCost: 15, totalCost: 7.5 },
      { materialId: 'mat-4', materialName: 'ثلج', quantity: 50, unit: 'g', unitCost: 0.01, totalCost: 0.5 },
      { materialId: 'mat-2', materialName: 'كوب بلاستيك', quantity: 1, unit: 'piece', unitCost: 1.5, totalCost: 1.5 },
      { materialId: 'mat-5', materialName: 'شفاطة', quantity: 1, unit: 'piece', unitCost: 0.2, totalCost: 0.2 },
    ],
  },
  {
    id: 'prod-3',
    name: 'لاتيه ساخن',
    sku: 'COFFEE-001',
    cost: 16,
    price: 50,
    profit: 34,
    category: 'مشروبات ساخنة',
    isActive: true,
    imageUrl: 'https://images.unsplash.com/photo-1541167760496-1628856ab772?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsYXR0ZSUyMGNvZmZlZXxlbnwxfHx8fDE3NjczODY5NjZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
    recipe: [
      { materialId: 'mat-6', materialName: 'بن اسبريسو', quantity: 18, unit: 'g', unitCost: 0.8, totalCost: 14.4 },
      { materialId: 'mat-7', materialName: 'حليب', quantity: 200, unit: 'ml', unitCost: 0.03, totalCost: 6 }, // Mock adjusted
      { materialId: 'mat-15', materialName: 'كوب ورقي', quantity: 1, unit: 'piece', unitCost: 2, totalCost: 2 },
    ],
  },
  {
    id: 'prod-4',
    name: 'تشيز برجر',
    sku: 'FOOD-001',
    cost: 36,
    price: 95,
    profit: 59,
    category: 'مأكولات',
    isActive: true,
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjaGVlc2VidXJnZXJ8ZW58MXx8fHwxNzY3Mzg2OTY2fDA&ixlib=rb-4.1.0&q=80&w=1080',
    recipe: [
      { materialId: 'mat-9', materialName: 'لحم برجر', quantity: 1, unit: 'piece', unitCost: 25, totalCost: 25 },
      { materialId: 'mat-10', materialName: 'خبز برجر', quantity: 1, unit: 'piece', unitCost: 5, totalCost: 5 },
      { materialId: 'mat-11', materialName: 'جبنة شيدر', quantity: 1, unit: 'piece', unitCost: 4, totalCost: 4 },
      { materialId: 'mat-14', materialName: 'علبة برجر', quantity: 1, unit: 'piece', unitCost: 2, totalCost: 2 },
    ],
  },
  {
    id: 'prod-5',
    name: 'بطاطس مقلية',
    sku: 'FOOD-002',
    cost: 14,
    price: 35,
    profit: 21,
    category: 'مأكولات',
    isActive: true,
    imageUrl: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmcmllc3xlbnwxfHx8fDE3NjczODY5NjZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
    recipe: [
      { materialId: 'mat-12', materialName: 'بطاطس مجمدة', quantity: 200, unit: 'g', unitCost: 0.06, totalCost: 12 },
      { materialId: 'mat-14', materialName: 'علبة', quantity: 1, unit: 'piece', unitCost: 2, totalCost: 2 },
    ],
  },
  {
    id: 'prod-6',
    name: 'كابتشينو',
    sku: 'COFFEE-002',
    cost: 15,
    price: 45,
    profit: 30,
    category: 'مشروبات ساخنة',
    isActive: true,
    imageUrl: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYXBwdWNjaW5vfGVufDF8fHx8MTc2NzM4Njk2Nnww&ixlib=rb-4.1.0&q=80&w=1080',
    recipe: [
        { materialId: 'mat-6', materialName: 'بن اسبريسو', quantity: 18, unit: 'g', unitCost: 0.8, totalCost: 14.4 },
        { materialId: 'mat-7', materialName: 'حليب', quantity: 150, unit: 'ml', unitCost: 0.03, totalCost: 4.5 },
        { materialId: 'mat-15', materialName: 'كوب ورقي', quantity: 1, unit: 'piece', unitCost: 2, totalCost: 2 },
    ],
  },
];

export const users: User[] = [
  { id: 'user-1', username: 'owner', password: '123', role: 'owner', fullName: 'المدير العام', isActive: true, createdAt: new Date(), salary: 10000, isSessionActive: false },
  { id: 'user-2', username: 'cashier', password: '123', role: 'cashier', fullName: 'أحمد كاشير', isActive: true, createdAt: new Date(), salary: 3500, isSessionActive: false },
  { id: 'user-3', username: 'kitchen', password: '123', role: 'kitchen', fullName: 'شيف حسن', isActive: true, createdAt: new Date(), salary: 4500, isSessionActive: false },
];

export const customers: Customer[] = [
  { id: 'cust-1', name: 'خالد محمد', phone: '01012345678', totalPoints: 1250, totalSpent: 1250, visitCount: 15, lastVisit: new Date('2025-01-20') },
  { id: 'cust-2', name: 'منى أحمد', phone: '01112345678', totalPoints: 450, totalSpent: 450, visitCount: 5, lastVisit: new Date('2025-01-18') },
  { id: 'cust-3', name: 'عمر شريف', phone: '01212345678', totalPoints: 2300, totalSpent: 2300, visitCount: 28, lastVisit: new Date('2025-01-22') },
  { id: 'cust-4', name: 'سارة علي', phone: '01512345678', totalPoints: 0, totalSpent: 0, visitCount: 1, lastVisit: new Date('2025-01-01') },
];

export const defaultSettings: SystemSettings = {
  storeName: 'رويال كافيه',
  receiptMessage: 'سعدنا بزيارتكم',
  taxRate: 14,
  deliveryFee: 15, // Default delivery fee
  currency: 'ج.م',
  workStartTime: '08:00',
  workEndTime: '00:00',
  lateThreshold: 15,
  loyaltyPointsPerCurrency: 1, // افتراضياً 1 نقطة لكل جنيه
};