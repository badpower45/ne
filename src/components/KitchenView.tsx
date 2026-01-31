import { useState, useEffect } from 'react';
import { Sale, OrderStatus } from '../types';
import { getSales, updateSaleStatus } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { toast } from 'sonner@2.0.3';
import { Clock, CheckCircle, RefreshCw, ChefHat, Timer, Hash } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatTime } from '../lib/dateUtils';
import { ScrollArea } from './ui/scroll-area';

export default function KitchenView() {
  const [activeOrders, setActiveOrders] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(false);

  // Poll for new orders every 10 seconds
  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      // In a real API, we would filter by status=pending on the server
      const allSales = await getSales();
      // Filter for orders that are pending or preparing
      // And sort by timestamp (oldest first)
      const pending = allSales
        .filter(s => s.status === 'pending' || s.status === 'preparing')
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      
      setActiveOrders(pending);
    } catch (error) {
      console.error('Error fetching kitchen orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (saleId: string, newStatus: OrderStatus) => {
    try {
      await updateSaleStatus(saleId, newStatus);
      toast.success(newStatus === 'preparing' ? 'جاري تحضير الطلب' : 'تم تجهيز الطلب');
      
      // Optimistic update or refetch
      if (newStatus === 'completed') {
        setActiveOrders(prev => prev.filter(o => o.id !== saleId));
      } else {
        setActiveOrders(prev => prev.map(o => o.id === saleId ? { ...o, status: newStatus } : o));
      }
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('حدث خطأ أثناء تحديث الحالة');
    }
  };

  const getElapsedTime = (timestamp: Date) => {
    const diff = Math.floor((new Date().getTime() - new Date(timestamp).getTime()) / 60000);
    return diff;
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 font-sans" dir="rtl">
      {/* Header */}
      <div className="flex justify-between items-center mb-8 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
        <div className="flex items-center gap-3">
           <div className="p-3 bg-[#FFB800]/10 rounded-full">
             <ChefHat className="w-8 h-8 text-[#FFB800]" />
           </div>
           <div>
             <h1 className="text-2xl font-bold text-gray-800">شاشة المطبخ</h1>
             <p className="text-gray-500 text-sm">إدارة الطلبات الحالية</p>
           </div>
        </div>
        
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="px-4 py-2 text-lg border-[#0B69FF] text-[#0B69FF] bg-blue-50">
             في الانتظار: {activeOrders.filter(o => o.status === 'pending').length}
          </Badge>
          <Badge variant="outline" className="px-4 py-2 text-lg border-[#FFB800] text-[#FFB800] bg-yellow-50">
             جاري التحضير: {activeOrders.filter(o => o.status === 'preparing').length}
          </Badge>
          
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={fetchOrders} 
            disabled={loading}
            className="hover:bg-gray-100"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Orders Grid */}
      {activeOrders.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-[60vh] text-gray-400">
           <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mb-4">
             <ChefHat className="w-12 h-12 opacity-30" />
           </div>
           <h2 className="text-xl font-medium">لا توجد طلبات جديدة</h2>
           <p>استمتع بالراحة الآن! ☕</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence>
            {activeOrders.map((order) => {
               const elapsed = getElapsedTime(order.timestamp);
               const isLate = elapsed > 15; // Red alert after 15 mins
               
               return (
                <motion.div
                  key={order.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.3 }}
                >
                  <Card className={`border-t-8 shadow-md h-full flex flex-col ${
                      order.status === 'preparing' ? 'border-t-[#FFB800]' : 'border-t-gray-300'
                    } ${isLate ? 'ring-2 ring-red-500 ring-offset-2' : ''}`}
                  >
                    <CardHeader className="pb-3 bg-gray-50/50 border-b">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="flex items-center gap-2 text-lg">
                            <Hash className="w-4 h-4 text-gray-400" />
                            {order.orderNumber ? `#${order.orderNumber}` : order.id.slice(-4)}
                          </CardTitle>
                          <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                             <Clock className="w-3 h-3" />
                             {formatTime(order.timestamp)}
                             {isLate && <span className="text-red-600 font-bold mr-1">(متأخر)</span>}
                          </div>
                        </div>
                        <Badge className={`${
                           order.status === 'preparing' ? 'bg-[#FFB800] text-black' : 'bg-gray-200 text-gray-700'
                        }`}>
                          {order.status === 'preparing' ? 'جاري التحضير' : 'انتظار'}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1 mt-2 text-xs font-mono text-gray-400">
                        <Timer className="w-3 h-3" />
                        منذ {elapsed} دقيقة
                      </div>
                    </CardHeader>
                    
                    <CardContent className="flex-1 py-4">
                       <ScrollArea className="h-[200px] pr-2">
                         <ul className="space-y-3">
                           {order.items.map((item, idx) => (
                             <li key={idx} className="flex justify-between items-center border-b border-dashed border-gray-100 pb-2 last:border-0">
                               <div className="flex items-center gap-2">
                                 <span className="w-6 h-6 flex items-center justify-center bg-blue-100 text-[#0B69FF] font-bold rounded-md text-sm">
                                   {item.quantity}
                                 </span>
                                 <span className="font-medium text-gray-800">{item.product.name}</span>
                               </div>
                             </li>
                           ))}
                         </ul>
                       </ScrollArea>
                       {order.customerName && (
                          <div className="mt-4 pt-3 border-t text-sm text-gray-600 flex justify-between">
                             <span>العميل:</span>
                             <span className="font-bold">{order.customerName}</span>
                          </div>
                       )}
                    </CardContent>
                    
                    <CardFooter className="pt-0 pb-4 px-4 flex gap-2">
                       {order.status === 'pending' ? (
                         <Button 
                            className="w-full bg-[#FFB800] hover:bg-[#e5a500] text-black font-semibold"
                            onClick={() => updateStatus(order.id, 'preparing')}
                          >
                            <ChefHat className="w-4 h-4 ml-2" />
                            بدء التحضير
                         </Button>
                       ) : (
                         <Button 
                            className="w-full bg-[#0B69FF] hover:bg-[#0056D6] text-white font-semibold"
                            onClick={() => updateStatus(order.id, 'completed')}
                          >
                            <CheckCircle className="w-4 h-4 ml-2" />
                            تم التجهيز
                         </Button>
                       )}
                    </CardFooter>
                  </Card>
                </motion.div>
               );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}