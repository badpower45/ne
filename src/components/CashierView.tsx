import { useState, useEffect } from 'react';
import { Product, CartItem, Sale, User, Waste, RawMaterial, Customer } from '../types';
import { getProducts, addSale, addWaste, getMaterials, getCustomers, addCustomer, getSettings } from '../lib/api';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Minus, Plus, FileText, Trash2, ShoppingCart, Search, Filter, Coffee, UtensilsCrossed, CupSoda, User as UserIcon, Phone, UserPlus, Star, AlertTriangle, Truck, Store, MapPin, CreditCard, Banknote, Package, ArrowLeftRight } from 'lucide-react';
import ReceiptPreview from './ReceiptPreview';
import AttendanceWidget from './AttendanceWidget';
import ShiftSummary from './ShiftSummary';
import { toast } from 'sonner@2.0.3';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { motion, AnimatePresence } from 'motion/react';
import { ScrollArea } from './ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Switch } from './ui/switch';

interface CashierViewProps {
  user: User;
}

export default function CashierView({ user }: CashierViewProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [currentSale, setCurrentSale] = useState<Sale | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showShiftSummary, setShowShiftSummary] = useState(false);
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  
  // WASTE MODE STATE
  const [isWasteMode, setIsWasteMode] = useState(false);
  const [wasteReason, setWasteReason] = useState('');

  // Settings
  const [deliveryFee, setDeliveryFee] = useState(0);

  // Order Type & Payment State
  const [orderType, setOrderType] = useState<'dine-in' | 'takeaway' | 'delivery'>('takeaway');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash');

  // Customer & Delivery State
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerPhone, setCustomerPhone] = useState('');
  const [showNewCustomerDialog, setShowNewCustomerDialog] = useState(false);
  const [showCustomerRequiredAlert, setShowCustomerRequiredAlert] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  
  // Extra Delivery Fields
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [backupPhone, setBackupPhone] = useState('');

  useEffect(() => {
    loadProducts();
    loadMaterials();
    loadCustomers();
    loadSettings();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [products, selectedCategory, searchQuery]);

  // Auto-fill address if customer selected and has address
  useEffect(() => {
    if (selectedCustomer && selectedCustomer.address) {
      setDeliveryAddress(selectedCustomer.address);
    }
    if (selectedCustomer && selectedCustomer.backupPhone) {
      setBackupPhone(selectedCustomer.backupPhone);
    }
  }, [selectedCustomer]);

  const loadSettings = async () => {
    const settings = await getSettings();
    setDeliveryFee(settings.deliveryFee || 0);
  };

  const loadProducts = async () => {
    try {
      const data = await getProducts();
      setProducts(data);
    } catch (error) {
      console.error('Error loading products:', error);
      toast.error('فشل تحميل المنتجات');
    }
  };

  const loadMaterials = async () => {
    try {
      const data = await getMaterials();
      setMaterials(data);
    } catch (error) {
      console.error('Error loading materials:', error);
    }
  };

  const loadCustomers = async () => {
     try {
        const data = await getCustomers();
        setCustomers(data);
     } catch (error) {
        console.error('Error loading customers:', error);
     }
  };

  const filterProducts = () => {
    let result = products;
    if (selectedCategory !== 'All') {
      result = result.filter(p => p.category === selectedCategory);
    }
    if (searchQuery) {
      result = result.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }
    setFilteredProducts(result);
  };

  const handleCustomerSearch = () => {
     const customer = customers.find(c => c.phone === customerPhone);
     if (customer) {
        setSelectedCustomer(customer);
        toast.success(`تم اختيار العميل: ${customer.name}`);
        setShowCustomerRequiredAlert(false);
     } else {
        setShowNewCustomerDialog(true);
     }
  };

  const handleAddCustomer = async () => {
     if (!newCustomerName || !customerPhone) return;
     
     const newCustomer: Customer = {
        id: `cust-${Date.now()}`,
        name: newCustomerName,
        phone: customerPhone,
        address: deliveryAddress || undefined,
        backupPhone: backupPhone || undefined,
        totalPoints: 0,
        totalSpent: 0,
        visitCount: 0,
        lastVisit: new Date(),
     };

     try {
        await addCustomer(newCustomer);
        setCustomers([...customers, newCustomer]);
        setSelectedCustomer(newCustomer);
        setShowNewCustomerDialog(false);
        setShowCustomerRequiredAlert(false);
        setNewCustomerName('');
        toast.success('تم تسجيل العميل الجديد بنجاح');
     } catch (error) {
        console.error('Error adding customer:', error);
        toast.error('فشل إضافة العميل');
     }
  };

  const categories = ['All', ...Array.from(new Set(products.map(p => p.category || 'Other')))];

  const addToCart = (product: Product) => {
    const existingItem = cart.find(item => item.product.id === product.id);
    
    if (existingItem) {
      updateQuantity(product.id, 1);
    } else {
      const newItem: CartItem = {
        product,
        quantity: 1,
        totalCost: product.cost,
        totalPrice: product.price,
        totalProfit: product.profit,
      };
      setCart([...cart, newItem]);
      toast.success(isWasteMode ? `تم إضافة ${product.name} للهالك` : `تم إضافة ${product.name}`);
    }
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prevCart => {
      const newCart = prevCart.map(item => {
        if (item.product.id === productId) {
          const newQuantity = item.quantity + delta;
          if (newQuantity <= 0) return null; // Remove item
          return {
            ...item,
            quantity: newQuantity,
            totalCost: item.product.cost * newQuantity,
            totalPrice: item.product.price * newQuantity,
            totalProfit: item.product.profit * newQuantity,
          };
        }
        return item;
      }).filter(Boolean) as CartItem[];
      return newCart;
    });
  };

  const handlePay = async () => {
    if (cart.length === 0) return;
    
    // VALIDATIONS
    if (orderType === 'delivery') {
      if (!selectedCustomer) {
        setShowCustomerRequiredAlert(true);
        toast.error('يجب اختيار عميل لطلب الدليفري');
        return;
      }
      if (!deliveryAddress) {
        toast.error('يجب إدخال عنوان التوصيل');
        return;
      }
    }

    const now = new Date();
    const sale: Sale = {
      id: `SALE-${Date.now()}`,
      items: cart,
      subtotal: cart.reduce((sum, item) => sum + item.totalPrice, 0),
      totalCost: cart.reduce((sum, item) => sum + item.totalCost, 0),
      totalProfit: cart.reduce((sum, item) => sum + item.totalProfit, 0),
      paymentMethod: paymentMethod,
      timestamp: now,
      cashierId: user.id,
      cashierName: user.fullName,
      status: 'pending',
      customerId: selectedCustomer?.id,
      customerName: selectedCustomer?.name,
      customerPhone: selectedCustomer?.phone || customerPhone,
      customerAddress: orderType === 'delivery' ? deliveryAddress : undefined,
      customerBackupPhone: orderType === 'delivery' ? backupPhone : undefined,
      orderType: orderType,
      orderNumber: Math.floor(Math.random() * 1000) + 1,
      deliveryFee: orderType === 'delivery' ? deliveryFee : 0,
    };

    try {
      await addSale(sale);
      setCurrentSale(sale);
      setShowReceipt(true);
      setCart([]);
      
      setSelectedCustomer(null);
      setCustomerPhone('');
      setDeliveryAddress('');
      setBackupPhone('');
      
      toast.success('تم إتمام البيع وتحويل الطلب للمطبخ');
      loadCustomers();
    } catch (error) {
      console.error('Error adding sale:', error);
      toast.error('فشل إتمام البيع');
    }
  };

  // --- WASTE HANDLER ---
  const handleRegisterWaste = async () => {
     if (cart.length === 0) return;
     if (!wasteReason) {
        toast.error('الرجاء كتابة سبب الهالك');
        return;
     }

     const now = new Date();
     
     // Loop through cart and create waste record for each item
     for (const item of cart) {
        const waste: Waste = {
           id: `waste-${Date.now()}-${Math.random()}`,
           productId: item.product.id,
           productName: item.product.name,
           quantity: item.quantity,
           unit: 'piece',
           unitCost: item.product.cost, // HIDDEN COST
           totalLoss: item.quantity * item.product.cost, // HIDDEN LOSS
           reason: wasteReason,
           date: now.toISOString().split('T')[0],
           timestamp: now,
           reportedBy: user.fullName,
           reportedById: user.id,
           type: 'product'
        };
        await addWaste(waste);
     }

     setCart([]);
     setWasteReason('');
     toast.success('تم تسجيل الهالك بنجاح');
     setIsWasteMode(false); // Optionally exit waste mode
  };

  const subtotal = cart.reduce((sum, item) => sum + item.totalPrice, 0);
  const currentDeliveryFee = orderType === 'delivery' ? deliveryFee : 0;
  const finalTotal = subtotal + currentDeliveryFee;

  const getCategoryIcon = (cat: string) => {
    if (cat.includes('مشروب')) return <CupSoda className="w-4 h-4" />;
    if (cat.includes('عصائر')) return <CupSoda className="w-4 h-4" />;
    if (cat.includes('قهوة') || cat.includes('ساخنة')) return <Coffee className="w-4 h-4" />;
    if (cat.includes('مأكولات')) return <UtensilsCrossed className="w-4 h-4" />;
    return <Filter className="w-4 h-4" />;
  };

  return (
    <div className={`h-[calc(100vh-65px)] flex flex-col lg:flex-row bg-gray-50 overflow-hidden ${isWasteMode ? 'bg-red-50/50' : ''}`} dir="rtl">
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden order-1 lg:order-1">
        {/* Top Bar */}
        <div className={`p-4 border-b flex justify-between items-center shadow-sm z-10 ${isWasteMode ? 'bg-red-100 border-red-200' : 'bg-white'}`}>
          <div>
            <h1 className={`text-xl font-bold ${isWasteMode ? 'text-red-800' : 'text-gray-800'}`}>
               {isWasteMode ? 'تسجيل هالك / خسائر' : 'نقطة البيع'}
            </h1>
            <p className="text-sm text-gray-500">مرحباً، {user.fullName}</p>
          </div>
          <div className="flex items-center gap-3">
             <div className="relative">
                <Search className="absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
                <Input 
                  className="w-64 pr-10 bg-white border-gray-200" 
                  placeholder="بحث عن منتج..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
             </div>
             
             {/* Waste Mode Toggle */}
             {user.role === 'cashier' && (
               <div className="flex items-center gap-2 bg-white p-1 rounded-lg border shadow-sm">
                  <span className={`text-xs font-bold px-2 ${!isWasteMode ? 'text-gray-800' : 'text-gray-400'}`}>بيع</span>
                  <Switch 
                     checked={isWasteMode} 
                     onCheckedChange={(checked) => {
                        setIsWasteMode(checked);
                        setCart([]); // Clear cart when switching modes to prevent confusion
                        setWasteReason('');
                     }} 
                     className="data-[state=checked]:bg-red-600"
                  />
                  <span className={`text-xs font-bold px-2 ${isWasteMode ? 'text-red-600' : 'text-gray-400'}`}>هالك</span>
               </div>
             )}
             
             {user.role === 'cashier' && !isWasteMode && (
                <Button variant="outline" size="sm" onClick={() => setShowShiftSummary(true)} className="gap-2">
                  <FileText className="h-4 w-4 text-blue-500" />
                  ملخص
                </Button>
            )}
          </div>
        </div>

        {/* Categories Bar */}
        <div className="bg-white border-b px-4 py-3 flex gap-2 overflow-x-auto scrollbar-hide">
           {categories.map(cat => (
             <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap
                  ${selectedCategory === cat 
                    ? (isWasteMode ? 'bg-red-600 text-white shadow-md' : 'bg-[#0B69FF] text-white shadow-md') 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
             >
                {cat === 'All' ? <Filter className="w-4 h-4" /> : getCategoryIcon(cat)}
                {cat === 'All' ? 'الكل' : cat}
             </button>
           ))}
        </div>

        {/* Products Grid */}
        <ScrollArea className="flex-1 p-6 bg-gray-50/50">
           {/* Attendance Widget for Cashiers */}
           {user.role === 'cashier' && !isWasteMode && (
              <div className="mb-6">
                <AttendanceWidget user={user} />
              </div>
            )}
           
           <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 pb-20">
             <AnimatePresence>
               {filteredProducts.map(product => (
                 <motion.div
                   key={product.id}
                   layout
                   initial={{ opacity: 0, scale: 0.9 }}
                   animate={{ opacity: 1, scale: 1 }}
                   exit={{ opacity: 0, scale: 0.9 }}
                   whileHover={{ y: -5 }}
                   transition={{ duration: 0.2 }}
                 >
                   <Card 
                     className={`cursor-pointer overflow-hidden border-0 shadow-sm hover:shadow-xl transition-all h-full group ${isWasteMode ? 'ring-2 ring-transparent hover:ring-red-200' : ''}`}
                     onClick={() => addToCart(product)}
                   >
                     <div className="aspect-[4/3] bg-gray-100 relative overflow-hidden">
                       {product.imageUrl ? (
                         <ImageWithFallback 
                           src={product.imageUrl} 
                           alt={product.name}
                           className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                         />
                       ) : (
                         <div className="w-full h-full flex items-center justify-center bg-blue-50 text-blue-300">
                           <Coffee className="w-12 h-12" />
                         </div>
                       )}
                       
                       {/* Waste Mode Overlay Indicator */}
                       {isWasteMode && (
                          <div className="absolute inset-0 bg-red-500/10 pointer-events-none flex items-center justify-center">
                             <Trash2 className="w-8 h-8 text-red-600 opacity-0 group-hover:opacity-50" />
                          </div>
                       )}

                       <Button 
                         size="icon" 
                         className={`absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity text-black hover:bg-white/90 shadow-lg rounded-full h-8 w-8 ${isWasteMode ? 'bg-red-50' : 'bg-white'}`}
                       >
                         {isWasteMode ? <Trash2 className="w-4 h-4 text-red-600" /> : <Plus className="w-5 h-5" />}
                       </Button>
                     </div>
                     <CardContent className="p-3">
                       <h3 className="font-semibold text-gray-800 line-clamp-1 mb-1">{product.name}</h3>
                       <div className="flex justify-between items-center">
                         {!isWasteMode ? (
                            <span className="font-bold text-[#0B69FF]">{product.price} ج.م</span>
                         ) : (
                            <span className="text-xs text-red-400 font-medium">تسجيل هالك</span>
                         )}
                         
                         {user.role === 'owner' && !isWasteMode && (
                            <Badge variant="secondary" className="text-[10px] h-5 px-1 bg-green-50 text-green-700">
                              ربح {product.profit}
                            </Badge>
                         )}
                       </div>
                     </CardContent>
                   </Card>
                 </motion.div>
               ))}
             </AnimatePresence>
           </div>
        </ScrollArea>
      </div>

      {/* Cart Sidebar */}
      <div className={`w-full lg:w-[400px] h-[40%] lg:h-auto bg-white border-t lg:border-t-0 lg:border-r shadow-2xl flex flex-col z-20 order-2 lg:order-2 ${isWasteMode ? 'border-red-200' : ''}`}>
        
        {/* Order Type Tabs (Hidden in Waste Mode) */}
        {!isWasteMode ? (
           <Tabs value={orderType} onValueChange={(v: any) => setOrderType(v)} className="w-full">
              <TabsList className="w-full rounded-none h-12 bg-gray-50 border-b p-0">
                 <TabsTrigger value="takeaway" className="flex-1 h-full rounded-none border-b-2 border-transparent data-[state=active]:border-[#0B69FF] data-[state=active]:text-[#0B69FF] data-[state=active]:bg-white">
                    <Store className="w-4 h-4 ml-2" />
                    تيك أواي / صالة
                 </TabsTrigger>
                 <TabsTrigger value="delivery" className="flex-1 h-full rounded-none border-b-2 border-transparent data-[state=active]:border-[#0B69FF] data-[state=active]:text-[#0B69FF] data-[state=active]:bg-white">
                    <Truck className="w-4 h-4 ml-2" />
                    دليفري
                 </TabsTrigger>
              </TabsList>
           </Tabs>
        ) : (
           <div className="h-12 bg-red-600 text-white flex items-center justify-center font-bold gap-2">
              <Trash2 className="w-5 h-5" />
              سلة الهالك
           </div>
        )}
        
        {/* Customer Section (Only in Sales Mode) */}
        {!isWasteMode && (
           <div className={`p-3 border-b transition-colors ${showCustomerRequiredAlert ? 'bg-red-50 border-red-200' : 'bg-blue-50/30'}`}>
              <div className="space-y-3">
                 {/* Customer Selector */}
                 {selectedCustomer ? (
                    <div className="flex justify-between items-center bg-white p-3 rounded-lg border border-blue-100 shadow-sm">
                       <div>
                          <div className="flex items-center gap-2">
                             <UserIcon className="w-4 h-4 text-[#0B69FF]" />
                             <span className="font-bold text-gray-800">{selectedCustomer.name}</span>
                          </div>
                          <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                             <Star className="w-3 h-3 text-[#FFB800] fill-[#FFB800]" />
                             <span>{selectedCustomer.totalPoints} نقطة</span>
                          </div>
                       </div>
                       <Button variant="ghost" size="sm" onClick={() => { setSelectedCustomer(null); setCustomerPhone(''); setDeliveryAddress(''); setBackupPhone(''); }}>
                          <Minus className="w-4 h-4 text-red-500" />
                       </Button>
                    </div>
                 ) : (
                    <div className="flex gap-2">
                       <div className="relative flex-1">
                          <Phone className="absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
                          <Input 
                             id="customer-phone-input"
                             placeholder="رقم هاتف العميل" 
                             className={`pr-9 h-9 text-sm ${showCustomerRequiredAlert ? 'border-red-400 bg-white ring-2 ring-red-100' : ''}`}
                             value={customerPhone}
                             onChange={(e) => setCustomerPhone(e.target.value)}
                             onKeyDown={(e) => e.key === 'Enter' && handleCustomerSearch()}
                             autoFocus={showCustomerRequiredAlert}
                          />
                       </div>
                       <Button size="sm" onClick={handleCustomerSearch} className={`h-9 w-9 p-0 ${showCustomerRequiredAlert ? 'bg-red-500 hover:bg-red-600' : 'bg-[#0B69FF]'}`}>
                          <Search className="w-4 h-4" />
                       </Button>
                    </div>
                 )}

                 {/* Delivery Fields */}
                 {orderType === 'delivery' && (
                    <div className="space-y-2 pt-2 border-t border-blue-200">
                       <div className="relative">
                          <MapPin className="absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
                          <Input 
                             placeholder="عنوان التوصيل (مطلوب)" 
                             className="pr-9 h-9 text-sm bg-white"
                             value={deliveryAddress}
                             onChange={(e) => setDeliveryAddress(e.target.value)}
                          />
                       </div>
                       <div className="relative">
                          <Phone className="absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
                          <Input 
                             placeholder="رقم احتياطي (اختياري)" 
                             className="pr-9 h-9 text-sm bg-white"
                             value={backupPhone}
                             onChange={(e) => setBackupPhone(e.target.value)}
                          />
                       </div>
                    </div>
                 )}
              </div>
           </div>
        )}

        {/* Waste Reason Input (Only in Waste Mode) */}
        {isWasteMode && (
           <div className="p-3 bg-red-50 border-b border-red-100 space-y-2">
              <Label className="text-red-800">سبب الهالك *</Label>
              <Textarea 
                 placeholder="اكتب سبب تلف المنتجات (مثال: سقوط، انتهاء صلاحية...)"
                 value={wasteReason}
                 onChange={(e) => setWasteReason(e.target.value)}
                 className="bg-white border-red-200 focus:border-red-500 min-h-[80px]"
              />
           </div>
        )}

        <ScrollArea className="flex-1 p-4">
          <div className="space-y-3">
            <AnimatePresence>
              {cart.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center h-64 text-gray-400 text-center"
                >
                  <div className={`p-6 rounded-full mb-4 ${isWasteMode ? 'bg-red-50' : 'bg-gray-100'}`}>
                     {isWasteMode ? <Trash2 className="w-10 h-10 text-red-300" /> : <ShoppingCart className="w-10 h-10 opacity-20" />}
                  </div>
                  <p>{isWasteMode ? 'أضف المنتجات التالفة' : 'ابدأ بإضافة المنتجات'}<br/>إلى السلة</p>
                </motion.div>
              ) : (
                cart.map((item) => (
                  <motion.div
                    key={item.product.id}
                    layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className={`flex items-center gap-3 bg-white p-3 rounded-xl border shadow-sm ${isWasteMode ? 'border-red-100' : 'border-gray-100'}`}
                  >
                     <div className="h-12 w-12 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                       {item.product.imageUrl && (
                         <ImageWithFallback 
                            src={item.product.imageUrl} 
                            alt={item.product.name}
                            className="h-full w-full object-cover"
                         />
                       )}
                     </div>
                     <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-900 truncate">{item.product.name}</h4>
                        {!isWasteMode && (
                           <div className="text-sm text-[#0B69FF] font-semibold">{item.totalPrice} ج.م</div>
                        )}
                        {isWasteMode && (
                           <div className="text-xs text-red-500">جاري الحساب...</div>
                        )}
                     </div>
                     <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-1">
                        <button 
                          onClick={() => updateQuantity(item.product.id, -1)}
                          className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white hover:shadow-sm transition-all text-gray-600"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-4 text-center text-sm font-medium">{item.quantity}</span>
                        <button 
                          onClick={() => updateQuantity(item.product.id, 1)}
                          className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white hover:shadow-sm transition-all text-gray-600"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                     </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </ScrollArea>

        {/* Footer Actions */}
        <div className="p-4 bg-white border-t space-y-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
           {!isWasteMode ? (
              // SALES MODE FOOTER
              <>
                 <div className="space-y-1">
                    <div className="flex justify-between items-center text-sm text-gray-500">
                       <span>المجموع الفرعي</span>
                       <span>{subtotal.toFixed(2)} ج.م</span>
                    </div>
                    {orderType === 'delivery' && (
                       <div className="flex justify-between items-center text-sm text-gray-500">
                         <span>رسوم التوصيل</span>
                         <span>{deliveryFee.toFixed(2)} ج.م</span>
                       </div>
                    )}
                    <div className="border-t pt-2 mt-2 flex justify-between items-center">
                       <span className="font-bold text-lg">الإجمالي</span>
                       <span className="font-bold text-2xl text-[#0B69FF]">{finalTotal.toFixed(2)} ج.م</span>
                    </div>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-2">
                    <Button 
                      variant={paymentMethod === 'cash' ? 'default' : 'outline'}
                      onClick={() => setPaymentMethod('cash')}
                      className={`w-full ${paymentMethod === 'cash' ? 'bg-green-600 hover:bg-green-700' : 'border-green-200 text-green-700'}`}
                    >
                      <Banknote className="w-4 h-4 ml-2" />
                      كاش (نقدي)
                    </Button>
                    <Button 
                      variant={paymentMethod === 'card' ? 'default' : 'outline'}
                      onClick={() => setPaymentMethod('card')}
                      className={`w-full ${paymentMethod === 'card' ? 'bg-blue-600 hover:bg-blue-700' : 'border-blue-200 text-blue-700'}`}
                    >
                      <CreditCard className="w-4 h-4 ml-2" />
                      فيزا (بطاقة)
                    </Button>
                 </div>

                 <div className="grid grid-cols-4 gap-2 pt-1">
                    <Button variant="outline" className="col-span-1 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setCart([])} disabled={cart.length === 0}>
                       <Trash2 className="w-5 h-5" />
                    </Button>
                    <Button 
                      className={`col-span-3 font-bold h-12 text-lg shadow-lg transition-all
                        ${paymentMethod === 'cash' ? 'bg-green-600 hover:bg-green-700 shadow-green-200' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'}`}
                      onClick={handlePay}
                      disabled={cart.length === 0}
                    >
                       إتمام {paymentMethod === 'cash' ? 'نقدي' : 'فيزا'} {finalTotal > 0 && `(${finalTotal.toFixed(2)})`}
                    </Button>
                 </div>
              </>
           ) : (
              // WASTE MODE FOOTER
              <>
                 <div className="flex justify-between items-center bg-red-50 p-3 rounded-lg border border-red-100">
                    <span className="text-red-800 font-medium">عدد العناصر المحدد</span>
                    <span className="font-bold text-xl text-red-600">{cart.reduce((s, i) => s + i.quantity, 0)}</span>
                 </div>
                 
                 <div className="grid grid-cols-4 gap-2 pt-1">
                    <Button variant="outline" className="col-span-1 border-gray-200 text-gray-600 hover:bg-gray-50" onClick={() => setCart([])} disabled={cart.length === 0}>
                       <Trash2 className="w-5 h-5" />
                    </Button>
                    <Button 
                      className="col-span-3 font-bold h-12 text-lg bg-red-600 hover:bg-red-700 shadow-lg shadow-red-200"
                      onClick={handleRegisterWaste}
                      disabled={cart.length === 0}
                    >
                       تسجيل الهالك وحفظ
                    </Button>
                 </div>
              </>
           )}
        </div>
      </div>

      {/* Receipt Preview */}
      <ReceiptPreview
        sale={currentSale}
        isOpen={showReceipt}
        onClose={() => setShowReceipt(false)}
      />

      {/* Shift Summary */}
      {user.role === 'cashier' && (
        <ShiftSummary
          isOpen={showShiftSummary}
          onClose={() => setShowShiftSummary(false)}
          user={user}
        />
      )}
    </div>
  );
}