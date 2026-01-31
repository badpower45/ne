import { Product, RawMaterial, User, Sale, Waste, SystemSettings, CartItem, Customer, Attendance, OrderStatus } from '../types';
import { products as initialProducts, rawMaterials as initialMaterials, users as initialUsers, defaultSettings, customers as initialCustomers } from './mockData';

// Keys
const KEYS = {
  PRODUCTS: 'pos_products',
  MATERIALS: 'pos_materials',
  USERS: 'pos_users',
  SALES: 'pos_sales',
  WASTE: 'pos_waste',
  SETTINGS: 'pos_settings',
  CUSTOMERS: 'pos_customers',
  CURRENT_USER: 'pos_current_user',
  ATTENDANCE: 'pos_attendance',
  SHIFTS: 'pos_shifts',
};

// Initialize
export const initializeStorage = () => {
  if (!localStorage.getItem(KEYS.PRODUCTS)) localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(initialProducts));
  if (!localStorage.getItem(KEYS.MATERIALS)) localStorage.setItem(KEYS.MATERIALS, JSON.stringify(initialMaterials));
  if (!localStorage.getItem(KEYS.USERS)) localStorage.setItem(KEYS.USERS, JSON.stringify(initialUsers));
  if (!localStorage.getItem(KEYS.SETTINGS)) localStorage.setItem(KEYS.SETTINGS, JSON.stringify(defaultSettings));
  if (!localStorage.getItem(KEYS.CUSTOMERS)) localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(initialCustomers));
  if (!localStorage.getItem(KEYS.SALES)) localStorage.setItem(KEYS.SALES, JSON.stringify([]));
  if (!localStorage.getItem(KEYS.WASTE)) localStorage.setItem(KEYS.WASTE, JSON.stringify([]));
  if (!localStorage.getItem(KEYS.ATTENDANCE)) localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify([]));
  if (!localStorage.getItem(KEYS.SHIFTS)) localStorage.setItem(KEYS.SHIFTS, JSON.stringify([]));
};

export const clearAllData = () => {
    localStorage.clear();
    initializeStorage();
};

// --- Settings Logic ---
export const getSettings = (): SystemSettings => {
   const data = localStorage.getItem(KEYS.SETTINGS);
   return data ? JSON.parse(data) : defaultSettings;
};

export const updateSettings = (settings: SystemSettings) => {
   localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
};

// --- Raw Materials & Inventory Logic ---

export const getRawMaterials = (): RawMaterial[] => {
  const data = localStorage.getItem(KEYS.MATERIALS);
  return data ? JSON.parse(data) : [];
};

export const updateRawMaterials = (materials: RawMaterial[]) => {
  localStorage.setItem(KEYS.MATERIALS, JSON.stringify(materials));
};

// CORE LOGIC: Deduct Inventory based on Sale Items & Recipes
export const processSaleInventory = (cartItems: CartItem[]): boolean => {
  const materials = getRawMaterials();
  let updatedMaterials = [...materials];
  
  cartItems.forEach(cartItem => {
    const product = getProducts().find(p => p.id === cartItem.product.id);
    if (!product) return;

    if (product.recipe && product.recipe.length > 0) {
      product.recipe.forEach(ingredient => {
        const materialIndex = updatedMaterials.findIndex(m => m.id === ingredient.materialId);
        if (materialIndex > -1) {
          const amountToDeduct = ingredient.quantity * cartItem.quantity;
          updatedMaterials[materialIndex].currentStock -= amountToDeduct;
        }
      });
    }
  });

  updateRawMaterials(updatedMaterials);
  return true;
};

// --- Products Logic ---

export const getProducts = (): Product[] => {
  const data = localStorage.getItem(KEYS.PRODUCTS);
  return data ? JSON.parse(data) : [];
};

export const updateProducts = (products: Product[]) => {
  localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
};

export const saveProduct = (updatedProduct: Product) => {
  const products = getProducts();
  const index = products.findIndex(p => p.id === updatedProduct.id);
  if (index >= 0) {
    products[index] = updatedProduct;
  } else {
    products.push(updatedProduct);
  }
  updateProducts(products);
};

// --- Sales Logic ---

export const getSales = (): Sale[] => {
  const data = localStorage.getItem(KEYS.SALES);
  return data ? JSON.parse(data) : [];
};

export const getTodaySales = (): Sale[] => {
   const today = new Date().toISOString().split('T')[0];
   const sales = getSales();
   return sales.filter(s => new Date(s.timestamp).toISOString().split('T')[0] === today);
};

export const saveSale = (sale: Sale) => {
  const sales = getSales();
  sales.push(sale);
  localStorage.setItem(KEYS.SALES, JSON.stringify(sales));
  processSaleInventory(sale.items);
  if (sale.customerId) {
     updateCustomerPoints(sale.customerId, sale.subtotal);
  }
};

export const updateSaleStatusInStorage = (saleId: string, status: OrderStatus) => {
   const sales = getSales();
   const index = sales.findIndex(s => s.id === saleId);
   if (index >= 0) {
      sales[index].status = status;
      localStorage.setItem(KEYS.SALES, JSON.stringify(sales));
   }
};

// --- Waste Logic ---

export const getWaste = (): Waste[] => {
  const data = localStorage.getItem(KEYS.WASTE);
  return data ? JSON.parse(data) : [];
};

export const saveWaste = (waste: Waste) => {
  const wastes = getWaste();
  wastes.push(waste);
  localStorage.setItem(KEYS.WASTE, JSON.stringify(wastes));

  const materials = getRawMaterials();
  
  // Case 1: Wasting a Raw Material directly
  if (waste.type === 'raw' && waste.materialId) {
    const index = materials.findIndex(m => m.id === waste.materialId);
    if (index >= 0) {
      materials[index].currentStock = Math.max(0, materials[index].currentStock - waste.quantity);
    }
  }
  // Case 2: Wasting a Product (Deduct ingredients)
  else if (waste.type === 'product' && waste.productId) {
     const products = getProducts();
     const product = products.find(p => p.id === waste.productId);
     if (product && product.recipe) {
        product.recipe.forEach(ingredient => {
           const matIndex = materials.findIndex(m => m.id === ingredient.materialId);
           if (matIndex >= 0) {
              const deduction = ingredient.quantity * waste.quantity;
              materials[matIndex].currentStock = Math.max(0, materials[matIndex].currentStock - deduction);
           }
        });
     }
  }

  updateRawMaterials(materials);
};

// --- Customers Logic ---

export const getCustomers = (): Customer[] => {
   const data = localStorage.getItem(KEYS.CUSTOMERS);
   return data ? JSON.parse(data) : [];
};

export const updateCustomerPoints = (customerId: string, amountSpent: number) => {
   const customers = getCustomers();
   const settings = getSettings();
   const pointsPerCurrency = settings.loyaltyPointsPerCurrency || 1; // افتراضياً 1 نقطة لكل جنيه
   
   const index = customers.findIndex(c => c.id === customerId);
   if (index >= 0) {
      customers[index].totalSpent += amountSpent;
      customers[index].totalPoints += Math.floor(amountSpent * pointsPerCurrency);
      customers[index].visitCount += 1;
      customers[index].lastVisit = new Date();
      localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(customers));
   }
};

export const addNewCustomer = (customer: Customer) => {
   const customers = getCustomers();
   customers.push(customer);
   localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(customers));
};

// --- Users & Auth ---

export const getCurrentUser = (): User | null => {
  const data = localStorage.getItem(KEYS.CURRENT_USER);
  return data ? JSON.parse(data) : null;
};

export const setCurrentUser = (user: User) => {
  localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
};

export const logout = () => {
  localStorage.removeItem(KEYS.CURRENT_USER);
};

export const getUsers = (): User[] => {
   const data = localStorage.getItem(KEYS.USERS);
   return data ? JSON.parse(data) : [];
};

export const addUser = (user: User) => {
   const users = getUsers();
   users.push(user);
   localStorage.setItem(KEYS.USERS, JSON.stringify(users));
};

export const updateUser = (user: User) => {
   const users = getUsers();
   const index = users.findIndex(u => u.id === user.id);
   if (index >= 0) {
      users[index] = user;
      localStorage.setItem(KEYS.USERS, JSON.stringify(users));
   }
};

export const updateUsersInStorage = (users: User[]) => {
   localStorage.setItem(KEYS.USERS, JSON.stringify(users));
};

export const deleteUser = (userId: string) => {
   const users = getUsers();
   const updatedUsers = users.filter(u => u.id !== userId);
   localStorage.setItem(KEYS.USERS, JSON.stringify(updatedUsers));
};

export const saveUser = (user: User) => {
   // This is likely duplicate of addUser/updateUser logic but kept for backward compatibility if needed
   const users = getUsers();
   const index = users.findIndex(u => u.id === user.id);
   if (index >= 0) {
      users[index] = user;
   } else {
      users.push(user);
   }
   localStorage.setItem(KEYS.USERS, JSON.stringify(users));
};

// --- Attendance Logic ---

export const getAttendanceRecords = (): Attendance[] => {
   const data = localStorage.getItem(KEYS.ATTENDANCE);
   return data ? JSON.parse(data) : [];
};

export const saveAttendanceRecord = (record: Attendance) => {
   const records = getAttendanceRecords();
   const index = records.findIndex(r => r.id === record.id);
   if (index >= 0) {
      records[index] = record;
   } else {
      records.push(record);
   }
   localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(records));
};

export const getShiftSummary = (userId: string) => {
   const sales = getSales().filter(s => s.cashierId === userId && !s.shiftId); 
   const today = new Date().toISOString().split('T')[0];
   const todaySales = sales.filter(s => s.timestamp && new Date(s.timestamp).toISOString().split('T')[0] === today);
   
   return {
      totalSales: todaySales.reduce((sum, s) => sum + s.subtotal, 0),
      orderCount: todaySales.length,
      cashSales: todaySales.filter(s => s.paymentMethod === 'cash').reduce((sum, s) => sum + s.subtotal, 0),
      cardSales: todaySales.filter(s => s.paymentMethod === 'card').reduce((sum, s) => sum + s.subtotal, 0),
   };
};