import { useState, useEffect, lazy, Suspense } from 'react';
import { User } from './types';
import Login from './components/Login';
import CashierView from './components/CashierView';
import KitchenView from './components/KitchenView';
import Dashboard from './components/Dashboard';
import LoadingSpinner from './components/LoadingSpinner';

// Lazy load heavy components for better performance
const ProductManagement = lazy(() => import('./components/ProductManagement'));
const UserManagement = lazy(() => import('./components/owner/UserManagement'));
const InventoryManagement = lazy(() => import('./components/owner/InventoryManagement'));
const SettingsPanel = lazy(() => import('./components/owner/SettingsPanel'));
const SalesReports = lazy(() => import('./components/owner/SalesReports'));
const AttendanceManagement = lazy(() => import('./components/owner/AttendanceManagement'));
const WasteManagement = lazy(() => import('./components/owner/WasteManagement'));
const ComprehensiveReport = lazy(() => import('./components/owner/ComprehensiveReport'));
const CustomerManagement = lazy(() => import('./components/owner/CustomerManagement'));

import { Button } from './components/ui/button';
import { initializeStorage, setCurrentUser, getCurrentUser, logout } from './lib/storage';
import { initializeData, resetAllSessions } from './lib/api';
import { products as initialProducts, rawMaterials, users as initialUsers, defaultSettings } from './lib/mockData';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner@2.0.3';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Users, 
  Warehouse,
  Settings,
  FileText,
  BarChart,
  Clock,
  Trash2,
  LogOut, 
  Smartphone, 
  Monitor,
  ChefHat,
  Menu,
  Contact
} from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from './components/ui/sheet';
import { ScrollArea } from './components/ui/scroll-area';

export default function App() {
  const [currentUser, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    initializeStorage();
    
    // Always reset sessions on app start/refresh to prevent lockouts
    resetAllSessions();
    
    const isInitialized = localStorage.getItem('db_initialized');
    if (!isInitialized) {
      try {
        await initializeData({
          products: initialProducts,
          materials: rawMaterials,
          users: initialUsers,
          settings: defaultSettings,
        });
        localStorage.setItem('db_initialized', 'true');
        toast.success('🎉 تم تهيئة النظام بنجاح - جاهز للاستخدام');
      } catch (error) {
        console.log('ℹ️ استخدام التخزين المحلي:', error);
        localStorage.setItem('db_initialized', 'true');
        toast.info('💾 النظام يعمل في الوضع المحلي');
      }
    }
    
    const savedUser = getCurrentUser();
    if (savedUser) {
      setUser(savedUser);
      if (savedUser.role === 'cashier') {
        setActiveTab('pos');
      } else if (savedUser.role === 'kitchen') {
        setActiveTab('kitchen');
      } else {
        setActiveTab('dashboard');
      }
    }
  };

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setUser(user);
    if (user.role === 'cashier') {
      setActiveTab('pos');
    } else if (user.role === 'kitchen') {
      setActiveTab('kitchen');
    } else {
      setActiveTab('dashboard');
    }
  };

  const handleLogout = () => {
    logout();
    setUser(null);
    setActiveTab('dashboard');
    setViewMode('desktop');
  };

  const menuItems = [
    { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
    { id: 'pos', label: 'نقطة البيع', icon: ShoppingCart },
    { id: 'kitchen', label: 'شاشة المطبخ', icon: ChefHat },
    { id: 'separator' }, // Visual separator
    { id: 'products', label: 'المنتجات والوصفات', icon: Package },
    { id: 'inventory', label: 'المخزون', icon: Warehouse },
    { id: 'waste', label: 'الهالك', icon: Trash2 },
    { id: 'separator' },
    { id: 'reports', label: 'المبيعات', icon: FileText },
    { id: 'comprehensive', label: 'التقرير الشامل', icon: BarChart },
    { id: 'separator' },
    { id: 'customers', label: 'العملاء', icon: Contact },
    { id: 'attendance', label: 'حضور وانصراف', icon: Clock },
    { id: 'users', label: 'المستخدمين', icon: Users },
    { id: 'settings', label: 'الإعدادات', icon: Settings },
  ];

  // Login Screen
  if (!currentUser) {
    return (
      <>
        <Login onLogin={handleLogin} />
        <Toaster position="top-center" dir="rtl" />
      </>
    );
  }

  // Cashier View
  if (currentUser.role === 'cashier') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b p-4 flex justify-between items-center" dir="rtl">
          <div>
            <h2>نظام نقطة البيع - شاشة الكاشير</h2>
            <p className="text-sm text-gray-600">مرحباً، {currentUser.fullName}</p>
          </div>
          <Button size="sm" variant="outline" onClick={handleLogout}>
            <LogOut className="ml-1 h-4 w-4" />
            خروج
          </Button>
        </div>
        <CashierView user={currentUser} />
        <Toaster position="top-center" dir="rtl" />
      </div>
    );
  }

  // Kitchen View
  if (currentUser.role === 'kitchen') {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="bg-white border-b p-4 flex justify-between items-center shadow-sm" dir="rtl">
          <div className="flex items-center gap-2">
             <ChefHat className="h-6 w-6 text-[#FFB800]" />
             <div>
               <h2 className="font-bold text-gray-800">نظام المطبخ (KDS)</h2>
               <p className="text-sm text-gray-500">مرحباً، {currentUser.fullName}</p>
             </div>
          </div>
          <Button size="sm" variant="outline" onClick={handleLogout} className="border-red-200 text-red-600 hover:bg-red-50">
            <LogOut className="ml-1 h-4 w-4" />
            خروج
          </Button>
        </div>
        <KitchenView />
        <Toaster position="top-center" dir="rtl" />
      </div>
    );
  }

  // Owner View - Mobile Dashboard
  if (viewMode === 'mobile') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b p-4 flex justify-between items-center" dir="rtl">
          <h2>نظام POS - عرض الموبايل</h2>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setViewMode('desktop')}
            >
              <Monitor className="ml-1 h-4 w-4" />
              ديسكتوب
            </Button>
            <Button size="sm" variant="outline" onClick={handleLogout}>
              <LogOut className="ml-1 h-4 w-4" />
              خروج
            </Button>
          </div>
        </div>
        <Dashboard isMobile={true} />
        <Toaster position="top-center" dir="rtl" />
      </div>
    );
  }

  // Owner View - Full Desktop Interface with Sidebar
  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white text-gray-800 border-l">
      <div className="p-6 border-b flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#0B69FF] flex items-center justify-center text-white shadow-lg shadow-blue-200">
          <LayoutDashboard className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-lg leading-tight">لوحة الإدارة</h1>
          <p className="text-xs text-gray-500">نظام POS الذكي</p>
        </div>
      </div>
      
      <ScrollArea className="flex-1 px-3 py-4">
        <div className="space-y-1">
          {menuItems.map((item, index) => {
            if (item.id === 'separator') {
              return <div key={`sep-${index}`} className="h-px bg-gray-100 my-2 mx-2" />;
            }
            const Icon = item.icon as any;
            return (
               <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
                    ${activeTab === item.id 
                      ? 'bg-[#0B69FF]/10 text-[#0B69FF] border-r-4 border-[#0B69FF]' 
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 border-transparent border-r-4'
                    }`}
               >
                  <Icon className={`w-5 h-5 ${activeTab === item.id ? 'text-[#0B69FF]' : 'text-gray-400'}`} />
                  {item.label}
               </button>
            );
          })}
        </div>
      </ScrollArea>

      <div className="p-4 border-t bg-gray-50">
        <div className="flex items-center gap-3 mb-3 px-2">
           <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
              <span className="text-xs font-bold">{currentUser.fullName.charAt(0)}</span>
           </div>
           <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{currentUser.fullName}</p>
              <p className="text-xs text-gray-500">المالك</p>
           </div>
        </div>
        <Button 
          variant="outline" 
          className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 border-red-100"
          onClick={handleLogout}
        >
          <LogOut className="ml-2 h-4 w-4" />
          تسجيل الخروج
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden" dir="rtl">
      {/* Desktop Sidebar */}
      <div className="hidden md:block w-64 h-full shadow-xl z-20">
        <SidebarContent />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Mobile Header */}
        <div className="md:hidden bg-white border-b p-4 flex justify-between items-center z-10">
           <div className="flex items-center gap-3">
              <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                 <SheetTrigger asChild>
                    <Button variant="ghost" size="icon">
                       <Menu className="w-6 h-6" />
                    </Button>
                 </SheetTrigger>
                 <SheetContent side="right" className="p-0 w-[280px]">
                    <SidebarContent />
                 </SheetContent>
              </Sheet>
              <span className="font-bold">لوحة الإدارة</span>
           </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto bg-gray-50/50 p-2 md:p-6 lg:p-8">
           <div className="max-w-[1920px] mx-auto h-full">
             <Suspense fallback={
                <div className="flex items-center justify-center h-full">
                   <LoadingSpinner />
                </div>
             }>
               {activeTab === 'dashboard' && <Dashboard isMobile={false} />}
               {activeTab === 'pos' && <div className="h-full border rounded-xl overflow-hidden shadow-sm bg-white"><CashierView user={currentUser} /></div>}
               {activeTab === 'kitchen' && <div className="h-full border rounded-xl overflow-hidden shadow-sm bg-gray-100"><KitchenView /></div>}
               {activeTab === 'products' && <ProductManagement />}
               {activeTab === 'inventory' && <InventoryManagement />}
               {activeTab === 'reports' && <SalesReports />}
               {activeTab === 'comprehensive' && <ComprehensiveReport />}
               {activeTab === 'attendance' && <AttendanceManagement />}
               {activeTab === 'waste' && <WasteManagement currentUser={currentUser} />}
               {activeTab === 'users' && <UserManagement />}
               {activeTab === 'customers' && <CustomerManagement />}
               {activeTab === 'settings' && <SettingsPanel />}
             </Suspense>
           </div>
        </div>
      </div>

      <Toaster position="top-center" dir="rtl" />
    </div>
  );
}