import { Product, RawMaterial, User, Sale, Waste, SystemSettings, Customer, Attendance, OrderStatus } from '../types';
import * as storage from './storage';

// Initialize System
export const resetAllSessions = () => {
  const users = storage.getUsers();
  if (users.length > 0) {
      const resetUsers = users.map(u => ({ ...u, isSessionActive: false }));
      storage.updateUsersInStorage(resetUsers);
  }
};

export const initializeData = async (data: any) => {
  storage.initializeStorage();
  
  // Safety check: ensure users exist. If empty, refill from initial data.
  const users = storage.getUsers();
  if (!users || users.length === 0) {
      const initialUsers = data.users || [];
      if (initialUsers.length > 0) {
         storage.updateUsersInStorage(initialUsers);
      }
  }
  
  // FIX: Reset all sessions on app initialization to prevent lockouts
  resetAllSessions();
  
  return true;
};

export const clearAllData = async () => {
    storage.clearAllData();
};

// --- Settings ---
export const getSettings = async (): Promise<SystemSettings> => {
    return storage.getSettings();
};

export const updateSettings = async (settings: SystemSettings) => {
    storage.updateSettings(settings);
};

// --- Products ---
export const getProducts = async (): Promise<Product[]> => {
  return storage.getProducts();
};

export const updateProducts = async (products: Product[]) => {
  storage.updateProducts(products); // Bulk update
};

export const saveSingleProduct = async (product: Product) => {
   storage.saveProduct(product);
};

// Alias for addProduct to match some components usage
export const addProduct = async (product: Product) => {
    storage.saveProduct(product);
};

// --- Raw Materials ---
export const getMaterials = async (): Promise<RawMaterial[]> => {
  return storage.getRawMaterials();
};

export const updateMaterials = async (materials: RawMaterial[]) => {
  storage.updateRawMaterials(materials);
};

export const addMaterial = async (material: RawMaterial) => {
    const materials = storage.getRawMaterials();
    materials.push(material);
    storage.updateRawMaterials(materials);
};

// --- Sales ---
export const addSale = async (sale: Sale) => {
  // Logic centralized in storage.ts to ensure inventory updates & customer loyalty are atomic
  storage.saveSale(sale); 
};

export const getSales = async (): Promise<Sale[]> => {
  return storage.getSales();
};

export const updateSaleStatus = async (saleId: string, status: OrderStatus) => {
    storage.updateSaleStatusInStorage(saleId, status);
};

// --- Waste ---
export const addWaste = async (waste: Waste) => {
  // Logic centralized in storage.ts
  storage.saveWaste(waste); 
};

export const getWaste = async (): Promise<Waste[]> => {
  return storage.getWaste();
};

// --- Customers ---
export const getCustomers = async (): Promise<Customer[]> => {
   return storage.getCustomers();
};

export const addCustomer = async (customer: Customer) => {
   storage.addNewCustomer(customer);
};

// --- Users & Session Management ---

export const loginUser = async (username: string, password: string): Promise<User | null> => {
  const users = storage.getUsers();
  const user = users.find(u => u.username === username && u.password === password);
  
  if (user) {
    // Set active session
    user.isSessionActive = true;
    storage.updateUser(user);
    storage.setCurrentUser(user);
  }
  return user || null;
};

export const logoutUser = async (userId: string) => {
   const users = storage.getUsers();
   const user = users.find(u => u.id === userId);
   if (user) {
      user.isSessionActive = false;
      storage.updateUser(user);
   }
   storage.logout();
};

export const forceLogoutUser = async (username: string) => {
    const users = storage.getUsers();
    const user = users.find(u => u.username === username);
    if (user) {
        user.isSessionActive = false;
        storage.updateUser(user);
    }
};

export const getUsers = async (): Promise<User[]> => {
  return storage.getUsers();
};

// --- Attendance ---

export const getAttendance = async (date: string, userId?: string): Promise<Attendance[]> => {
   const records = storage.getAttendanceRecords();
   return records.filter(r => {
      const recordDate = new Date(r.checkIn).toISOString().split('T')[0];
      const matchDate = recordDate === date;
      const matchUser = userId ? r.userId === userId : true;
      return matchDate && matchUser;
   });
};

export const checkIn = async (userId: string, userName: string): Promise<Attendance> => {
   const now = new Date();
   const today = now.toISOString().split('T')[0];
   
   // Check if already checked in
   const records = await getAttendance(today, userId);
   const openSession = records.find(r => !r.checkOut);
   
   if (openSession) {
      throw new Error('المستخدم مسجل دخول بالفعل');
   }

   const record: Attendance = {
      id: `att-${Date.now()}`,
      userId,
      userName,
      checkIn: now,
      date: today,
      status: 'present',
   };
   
   storage.saveAttendanceRecord(record);
   return record;
};

export const checkOut = async (userId: string): Promise<Attendance> => {
   const now = new Date();
   const today = now.toISOString().split('T')[0];
   
   const records = await getAttendance(today, userId);
   const openSession = records.find(r => !r.checkOut);
   
   if (!openSession) {
      throw new Error('لم يتم تسجيل الدخول اليوم');
   }

   const durationMs = now.getTime() - new Date(openSession.checkIn).getTime();
   const workHours = durationMs / (1000 * 60 * 60);

   const updatedRecord: Attendance = {
      ...openSession,
      checkOut: now,
      workHours: workHours
   };
   
   storage.saveAttendanceRecord(updatedRecord);
   return updatedRecord;
};

// --- Shifts ---

export const getShiftSummary = async (userId: string) => {
   return storage.getShiftSummary(userId);
};

export const closeShift = async (userId: string, cashData: any) => {
   // In a real app, this would save a Shift record and probably mark Sales with a shiftId
   // For this mock, we just return success
   return { success: true };
};