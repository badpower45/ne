import { useState, useEffect } from 'react';
import { RawMaterial } from '../../types';
import { getRawMaterials, updateRawMaterials } from '../../lib/storage'; // Assuming direct storage access for sync
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { ScrollArea } from '../ui/scroll-area';
import { Search, ShoppingCart, Plus, Minus, Truck, CheckCircle, XCircle, Clock, Package, AlertTriangle, ArrowLeftRight, History } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { format } from 'date-fns';
import { arEG } from 'date-fns/locale';

// --- Types for this System ---
interface TransferItem {
  materialId: string;
  materialName: string;
  unit: string;
  quantity: number;
  currentStock: number; // Snapshot at time of request
  warehouseStock: number; // Snapshot
}

interface TransferOrder {
  id: string;
  requesterName: string;
  requestDate: string; // ISO Date
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  items: TransferItem[];
  notes?: string;
  approvedDate?: string;
  rejectionReason?: string;
}

export default function StockTransferSystem() {
  // State
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [orders, setOrders] = useState<TransferOrder[]>([]);
  const [cart, setCart] = useState<TransferItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // UI States
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<TransferOrder | null>(null);

  // Load Data
  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    // Load Materials
    const mats = getRawMaterials();
    setMaterials(mats);

    // Load Orders from LocalStorage (Simulating Backend)
    const savedOrders = localStorage.getItem('transfer_orders');
    if (savedOrders) {
      setOrders(JSON.parse(savedOrders));
    }
  };

  const saveOrders = (newOrders: TransferOrder[]) => {
    setOrders(newOrders);
    localStorage.setItem('transfer_orders', JSON.stringify(newOrders));
  };

  // --- Cart Functions ---

  const addToCart = (material: RawMaterial) => {
    const existing = cart.find(i => i.materialId === material.id);
    if (existing) {
      toast.info('المادة موجودة بالفعل في طلب التحويل');
      return;
    }

    const newItem: TransferItem = {
      materialId: material.id,
      materialName: material.name,
      unit: material.unit,
      quantity: 1,
      currentStock: material.currentStock,
      warehouseStock: material.externalStock || 0
    };
    setCart([...cart, newItem]);
    toast.success('تمت الإضافة للسلة');
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.materialId === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(i => i.materialId !== id));
  };

  const submitOrder = () => {
    if (cart.length === 0) return;

    const newOrder: TransferOrder = {
      id: `TR-${Date.now().toString().slice(-6)}`,
      requesterName: 'مدير المطبخ', // Mock user
      requestDate: new Date().toISOString(),
      status: 'pending',
      items: cart,
      notes: ''
    };

    saveOrders([newOrder, ...orders]);
    setCart([]);
    toast.success('تم إرسال طلب التحويل بنجاح');
  };

  // --- Approval Logic ---

  const handleApprove = (order: TransferOrder) => {
    // 1. Check Warehouse Stock availability for ALL items
    const currentMaterials = getRawMaterials(); // Get fresh data
    let possible = true;
    const insufficientItems: string[] = [];

    order.items.forEach(item => {
      const mat = currentMaterials.find(m => m.id === item.materialId);
      if (!mat || (mat.externalStock || 0) < item.quantity) {
        possible = false;
        insufficientItems.push(item.materialName);
      }
    });

    if (!possible) {
      toast.error(`رصيد المستودع لا يكفي لـ: ${insufficientItems.join(', ')}`);
      return;
    }

    // 2. Execute Transfer
    const updatedMaterials = currentMaterials.map(mat => {
      const orderItem = order.items.find(i => i.materialId === mat.id);
      if (orderItem) {
        return {
          ...mat,
          currentStock: mat.currentStock + orderItem.quantity, // Add to Kitchen
          externalStock: (mat.externalStock || 0) - orderItem.quantity // Deduct from Warehouse
        };
      }
      return mat;
    });

    updateRawMaterials(updatedMaterials);
    setMaterials(updatedMaterials); // Update local state

    // 3. Update Order Status
    const updatedOrders = orders.map(o => 
      o.id === order.id 
        ? { ...o, status: 'approved' as const, approvedDate: new Date().toISOString() } 
        : o
    );
    saveOrders(updatedOrders);
    setIsReviewOpen(false);
    toast.success(`تمت الموافقة على الطلب #${order.id} وتحويل المخزون`);
  };

  const handleReject = (order: TransferOrder) => {
    const updatedOrders = orders.map(o => 
      o.id === order.id 
        ? { ...o, status: 'rejected' as const, approvedDate: new Date().toISOString() } 
        : o
    );
    saveOrders(updatedOrders);
    setIsReviewOpen(false);
    toast.info('تم رفض الطلب');
  };

  // --- Filtering ---
  const filteredMaterials = materials.filter(m => 
    m.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6" dir="rtl">
      
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-blue-50 border-blue-200">
           <CardContent className="p-4 flex items-center justify-between">
              <div>
                 <p className="text-sm text-blue-600 font-medium">الطلبات المعلقة</p>
                 <h3 className="text-2xl font-bold text-blue-900">{orders.filter(o => o.status === 'pending').length}</h3>
              </div>
              <div className="bg-blue-100 p-3 rounded-full">
                 <Clock className="w-6 h-6 text-blue-600" />
              </div>
           </CardContent>
        </Card>
        <Card className="bg-green-50 border-green-200">
           <CardContent className="p-4 flex items-center justify-between">
              <div>
                 <p className="text-sm text-green-600 font-medium">تم التحويل (اليوم)</p>
                 <h3 className="text-2xl font-bold text-green-900">
                    {orders.filter(o => o.status === 'approved' && new Date(o.approvedDate!).toDateString() === new Date().toDateString()).length}
                 </h3>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                 <Truck className="w-6 h-6 text-green-600" />
              </div>
           </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="new_request" className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-12">
          <TabsTrigger value="new_request" className="gap-2 text-base">
            <ShoppingCart className="w-4 h-4" />
            طلب جديد (السلة: {cart.length})
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2 text-base relative">
            <History className="w-4 h-4" />
            سجل الطلبات والموافقات
            {orders.some(o => o.status === 'pending') && (
               <span className="absolute top-1 left-1 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
               </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* --- TAB 1: NEW REQUEST (Cart System) --- */}
        <TabsContent value="new_request" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left: Product Catalog */}
            <div className="lg:col-span-2 space-y-4">
               <div className="relative">
                  <Search className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
                  <Input 
                     placeholder="بحث عن مواد في المستودع..." 
                     className="pr-10 bg-white"
                     value={searchQuery}
                     onChange={e => setSearchQuery(e.target.value)}
                  />
               </div>

               <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredMaterials.map(mat => (
                     <Card key={mat.id} className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer border-dashed border-gray-300 group hover:border-blue-300">
                        <CardContent className="p-4">
                           <div className="flex justify-between items-start mb-2">
                              <div>
                                 <h4 className="font-bold text-gray-800">{mat.name}</h4>
                                 <p className="text-xs text-gray-500">{mat.category}</p>
                              </div>
                              <Badge variant={mat.externalStock && mat.externalStock > 0 ? "secondary" : "destructive"}>
                                 {mat.externalStock || 0} {mat.unit}
                              </Badge>
                           </div>
                           <div className="flex justify-between items-center mt-3">
                              <span className="text-xs text-gray-400">المخزون الداخلي: {mat.currentStock}</span>
                              <Button size="sm" variant="outline" className="h-8 gap-1 group-hover:bg-blue-50 group-hover:text-blue-600" onClick={() => addToCart(mat)}>
                                 <Plus className="w-3 h-3" />
                                 إضافة
                              </Button>
                           </div>
                        </CardContent>
                     </Card>
                  ))}
               </div>
            </div>

            {/* Right: Cart Summary */}
            <div className="lg:col-span-1">
               <Card className="sticky top-4 border-t-4 border-t-blue-600 shadow-lg">
                  <CardHeader className="bg-gray-50/50 pb-3 border-b">
                     <CardTitle className="flex items-center gap-2 text-lg">
                        <ShoppingCart className="w-5 h-5 text-blue-600" />
                        طلب التحويل الحالي
                     </CardTitle>
                     <CardDescription>المواد المراد نقلها من المستودع</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                     <ScrollArea className="h-[400px] p-4">
                        {cart.length === 0 ? (
                           <div className="text-center py-10 text-gray-400 flex flex-col items-center">
                              <ShoppingCart className="w-12 h-12 mb-2 opacity-20" />
                              <p>السلة فارغة</p>
                              <p className="text-xs">اختر مواد من القائمة لإضافتها</p>
                           </div>
                        ) : (
                           <div className="space-y-3">
                              {cart.map((item, idx) => (
                                 <div key={idx} className="bg-white border rounded-lg p-3 shadow-sm flex flex-col gap-2">
                                    <div className="flex justify-between items-start">
                                       <span className="font-bold text-sm">{item.materialName}</span>
                                       <button onClick={() => removeFromCart(item.materialId)} className="text-gray-400 hover:text-red-500">
                                          <XCircle className="w-4 h-4" />
                                       </button>
                                    </div>
                                    <div className="flex items-center justify-between bg-gray-50 p-1 rounded">
                                       <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateCartQty(item.materialId, -1)}>
                                          <Minus className="w-3 h-3" />
                                       </Button>
                                       <span className="font-bold text-sm">{item.quantity} {item.unit}</span>
                                       <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateCartQty(item.materialId, 1)}>
                                          <Plus className="w-3 h-3" />
                                       </Button>
                                    </div>
                                    <div className="text-[10px] text-gray-500 flex justify-between px-1">
                                       <span>متاح بالمستودع: {item.warehouseStock}</span>
                                       {(item.warehouseStock < item.quantity) && (
                                          <span className="text-red-500 font-bold flex items-center gap-1">
                                             <AlertTriangle className="w-3 h-3" />
                                             غير متوفر
                                          </span>
                                       )}
                                    </div>
                                 </div>
                              ))}
                           </div>
                        )}
                     </ScrollArea>
                     <div className="p-4 border-t bg-gray-50">
                        <Button className="w-full bg-blue-600 hover:bg-blue-700 text-lg h-12 gap-2" disabled={cart.length === 0} onClick={submitOrder}>
                           <Truck className="w-5 h-5" />
                           إرسال الطلب ({cart.length})
                        </Button>
                     </div>
                  </CardContent>
               </Card>
            </div>

          </div>
        </TabsContent>

        {/* --- TAB 2: HISTORY & APPROVAL --- */}
        <TabsContent value="history">
          <Card>
             <CardHeader>
                <CardTitle>سجل طلبات التحويل</CardTitle>
                <CardDescription>متابعة حالة الطلبات والموافقة عليها</CardDescription>
             </CardHeader>
             <CardContent className="overflow-x-auto">
                <Table>
                   <TableHeader>
                      <TableRow>
                         <TableHead className="text-right">رقم الطلب</TableHead>
                         <TableHead className="text-right">التاريخ</TableHead>
                         <TableHead className="text-right">الطالب</TableHead>
                         <TableHead className="text-right">الأصناف</TableHead>
                         <TableHead className="text-right">الحالة</TableHead>
                         <TableHead className="text-right">الإجراء</TableHead>
                      </TableRow>
                   </TableHeader>
                   <TableBody>
                      {orders.sort((a,b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime()).map(order => (
                         <TableRow key={order.id}>
                            <TableCell className="font-mono font-bold">{order.id}</TableCell>
                            <TableCell>{format(new Date(order.requestDate), 'dd MMM, HH:mm', { locale: arEG })}</TableCell>
                            <TableCell>{order.requesterName}</TableCell>
                            <TableCell>
                               <div className="flex -space-x-2 space-x-reverse overflow-hidden">
                                  {order.items.slice(0, 3).map((i, idx) => (
                                     <div key={idx} className="bg-gray-100 border rounded px-1 text-xs whitespace-nowrap z-0 relative">
                                        {i.materialName}
                                     </div>
                                  ))}
                                  {order.items.length > 3 && (
                                     <span className="text-xs text-gray-500 pr-2">+{order.items.length - 3}</span>
                                  )}
                               </div>
                            </TableCell>
                            <TableCell>
                               {order.status === 'pending' && <Badge className="bg-yellow-500 hover:bg-yellow-600">قيد الانتظار</Badge>}
                               {order.status === 'approved' && <Badge className="bg-green-600 hover:bg-green-700">تم التحويل</Badge>}
                               {order.status === 'rejected' && <Badge variant="destructive">مرفوض</Badge>}
                            </TableCell>
                            <TableCell>
                               <Button variant="outline" size="sm" onClick={() => { setSelectedOrder(order); setIsReviewOpen(true); }}>
                                  التفاصيل / إجراء
                               </Button>
                            </TableCell>
                         </TableRow>
                      ))}
                      {orders.length === 0 && (
                         <TableRow>
                            <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                               لا توجد طلبات سابقة
                            </TableCell>
                         </TableRow>
                      )}
                   </TableBody>
                </Table>
             </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Review Dialog */}
      <Dialog open={isReviewOpen} onOpenChange={setIsReviewOpen}>
         <DialogContent className="max-w-[95vw] sm:max-w-3xl" dir="rtl">
            <DialogHeader>
               <DialogTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  تفاصيل طلب التحويل #{selectedOrder?.id}
               </DialogTitle>
               <DialogDescription>
                  تاريخ الطلب: {selectedOrder && format(new Date(selectedOrder.requestDate), 'PPP p', { locale: arEG })}
               </DialogDescription>
            </DialogHeader>

            {selectedOrder && (
               <div className="space-y-4">
                  <div className="bg-gray-50 p-4 rounded-lg border overflow-x-auto">
                     <div className="flex justify-between items-center mb-4 min-w-[500px]">
                        <h4 className="font-bold text-gray-700">قائمة المواد المطلوبة</h4>
                        <Badge variant={selectedOrder.status === 'pending' ? 'outline' : 'secondary'}>
                           {selectedOrder.status === 'pending' ? 'بانتظار الموافقة' : selectedOrder.status}
                        </Badge>
                     </div>
                     <Table>
                        <TableHeader>
                           <TableRow>
                              <TableHead className="text-right">المادة</TableHead>
                              <TableHead className="text-right">الكمية المطلوبة</TableHead>
                              <TableHead className="text-right">رصيد المستودع (الحالي)</TableHead>
                              <TableHead className="text-right">الحالة</TableHead>
                           </TableRow>
                        </TableHeader>
                        <TableBody>
                           {selectedOrder.items.map((item, idx) => {
                              // Find current live stock for check
                              const liveMat = materials.find(m => m.id === item.materialId);
                              const available = liveMat?.externalStock || 0;
                              const isEnough = available >= item.quantity;

                              return (
                                 <TableRow key={idx}>
                                    <TableCell className="font-medium">{item.materialName}</TableCell>
                                    <TableCell className="font-bold text-blue-600">{item.quantity} {item.unit}</TableCell>
                                    <TableCell>{available} {item.unit}</TableCell>
                                    <TableCell>
                                       {isEnough ? (
                                          <span className="text-green-600 text-xs flex items-center gap-1"><CheckCircle className="w-3 h-3"/> متوفر</span>
                                       ) : (
                                          <span className="text-red-600 text-xs flex items-center gap-1 font-bold"><XCircle className="w-3 h-3"/> عجز ({available - item.quantity})</span>
                                       )}
                                    </TableCell>
                                 </TableRow>
                              );
                           })}
                        </TableBody>
                     </Table>
                  </div>

                  {selectedOrder.status === 'pending' && (
                     <DialogFooter className="gap-2 sm:justify-start">
                        <Button 
                           className="bg-green-600 hover:bg-green-700 w-full sm:w-auto" 
                           onClick={() => handleApprove(selectedOrder)}
                        >
                           <CheckCircle className="w-4 h-4 ml-2" />
                           موافقة وتنفيذ التحويل
                        </Button>
                        <Button 
                           variant="destructive" 
                           className="w-full sm:w-auto"
                           onClick={() => handleReject(selectedOrder)}
                        >
                           <XCircle className="w-4 h-4 ml-2" />
                           رفض الطلب
                        </Button>
                     </DialogFooter>
                  )}
               </div>
            )}
         </DialogContent>
      </Dialog>
    </div>
  );
}