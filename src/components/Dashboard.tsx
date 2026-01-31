import { useState, useEffect, memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { getSales, getMaterials, getWaste, getAttendance, getUsers } from '../lib/api';
import { DashboardStats, PurchaseSuggestion } from '../types';
import { TrendingUp, ShoppingCart, DollarSign, AlertTriangle, Package, RefreshCw, Trash2, Users, TrendingDown, Calendar, ArrowRight, CreditCard, Banknote } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, LineChart, Line } from 'recharts';
import { formatDate } from '../lib/dateUtils';
import { motion } from 'motion/react';

interface DashboardProps {
  isMobile?: boolean;
}

// Memoized Components for better performance
const StatCard = memo(({ title, value, subtitle, icon: Icon, color, trend }: any) => (
  <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.2 }}>
    <Card className="hover:shadow-lg transition-shadow border-t-4" style={{ borderTopColor: color }}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-gray-500">{title}</CardTitle>
        <div className={`p-2 rounded-full bg-opacity-10`} style={{ backgroundColor: `${color}10` }}>
          <Icon className="h-5 w-5" style={{ color }} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <div className="flex items-center mt-1">
          {trend && (
             <span className={`text-xs font-medium flex items-center ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {trend >= 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                {Math.abs(trend)}%
             </span>
          )}
          <p className="text-xs text-gray-500 mr-2">{subtitle}</p>
        </div>
      </CardContent>
    </Card>
  </motion.div>
));

const PaymentStatsCard = memo(({ cashTotal, cardTotal }: { cashTotal: number, cardTotal: number }) => (
   <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.2 }}>
     <Card className="hover:shadow-lg transition-shadow border-t-4 border-indigo-500">
       <CardHeader className="flex flex-row items-center justify-between pb-2">
         <CardTitle className="text-sm font-medium text-gray-500">طرق الدفع</CardTitle>
         <div className="p-2 rounded-full bg-indigo-50">
           <CreditCard className="h-5 w-5 text-indigo-500" />
         </div>
       </CardHeader>
       <CardContent>
         <div className="space-y-3">
            <div className="flex justify-between items-center">
               <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Banknote className="w-4 h-4 text-green-600" />
                  <span>نقدي (كاش)</span>
               </div>
               <span className="font-bold">{cashTotal.toFixed(2)} ج.م</span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
               <div 
                  className="h-full bg-green-500" 
                  style={{ width: `${(cashTotal / (cashTotal + cardTotal || 1)) * 100}%` }} 
               />
            </div>
            <div className="flex justify-between items-center">
               <div className="flex items-center gap-2 text-sm text-gray-600">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span>فيزا (بطاقة)</span>
               </div>
               <span className="font-bold">{cardTotal.toFixed(2)} ج.م</span>
            </div>
         </div>
       </CardContent>
     </Card>
   </motion.div>
));

const AlertCard = memo(({ items, type }: any) => {
  if (items.length === 0) return null;

  return (
    <Card className="border-red-200 bg-red-50/50 shadow-sm">
      <CardHeader className="flex flex-row items-center gap-2 pb-3">
        <div className="p-2 bg-red-100 rounded-full">
           <AlertTriangle className="h-5 w-5 text-red-600" />
        </div>
        <div>
           <CardTitle className="text-base text-red-900">{type === 'stock' ? 'تنبيهات المخزون' : 'تحذيرات'}</CardTitle>
           <CardDescription className="text-red-700">مواد اقتربت من النفاد</CardDescription>
        </div>
        <Badge variant="destructive" className="mr-auto">{items.length}</Badge>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-48 overflow-auto pr-1 custom-scrollbar">
          {items.map((item: any) => (
            <div key={item.id} className="flex justify-between items-center p-3 bg-white rounded-lg shadow-sm border border-red-100">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 bg-gray-100 rounded-full flex items-center justify-center">
                   <Package className="h-4 w-4 text-gray-500" />
                </div>
                <div>
                   <span className="text-sm font-semibold block">{item.name}</span>
                   <span className="text-xs text-gray-500">{item.category}</span>
                </div>
              </div>
              <Badge variant="destructive" className="text-xs">
                {item.currentStock} {item.unit}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
});

const PurchaseSuggestionsCard = memo(({ suggestions }: any) => {
  if (suggestions.length === 0) return null;

  const totalCost = suggestions.reduce((sum: number, s: any) => sum + (s.estimatedCost || 0), 0);

  return (
    <Card className="border-blue-200 bg-blue-50/50 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <div className="p-2 bg-blue-100 rounded-full">
            <ShoppingCart className="h-5 w-5 text-[#0B69FF]" />
          </div>
          <div>
             <span className="text-[#0B69FF]">اقتراحات الشراء</span>
             <p className="text-sm text-gray-500 font-normal mt-1">بناءً على معدلات الاستهلاك</p>
          </div>
          <Badge className="bg-[#0B69FF] mr-auto">{suggestions.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-64 overflow-auto pr-1 custom-scrollbar">
          {suggestions.map((suggestion: any) => (
            <div key={suggestion.material.id} className="flex justify-between items-center p-3 bg-white rounded-lg shadow-sm border border-blue-100">
              <div>
                <div className="font-bold text-gray-800">{suggestion.material.name}</div>
                <div className="text-xs text-gray-600 mt-1">
                  مطلوب: <span className="font-semibold text-[#0B69FF]">{(suggestion.neededQuantity || 0).toFixed(0)} {suggestion.material.unit}</span>
                </div>
              </div>
              <Badge className="bg-[#FFB800] text-black hover:bg-[#FFB800]/90">
                {(suggestion.estimatedCost || 0).toFixed(2)} ج.م
              </Badge>
            </div>
          ))}
          <div className="pt-4 border-t mt-4">
            <div className="flex justify-between items-center p-3 bg-blue-100 rounded-lg">
              <span className="font-medium text-blue-900">إجمالي التكلفة التقديرية:</span>
              <span className="text-[#0B69FF] text-xl font-bold">{totalCost.toFixed(2)} ج.م</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

export default function Dashboard({ isMobile = false }: DashboardProps) {
  const [stats, setStats] = useState<DashboardStats>({
    todaySales: 0,
    todayProfit: 0,
    todayOrders: 0,
    lowStockItems: [],
    purchaseSuggestions: [],
    todayWaste: 0,
    presentEmployees: 0,
    totalEmployees: 0,
    paymentMethods: { cash: 0, card: 0 }
  });
  const [loading, setLoading] = useState(false);

  const loadStats = async () => {
    setLoading(true);
    try {
      const today = formatDate(new Date(), 'yyyy-MM-dd');
      
      const [sales, materials, waste, attendance, users] = await Promise.all([
        getSales(),
        getMaterials(),
        getWaste(today),
        getAttendance(today),
        getUsers()
      ]);

      // Filter today's sales
      const todaySales = sales.filter(s => {
        const saleDate = formatDate(new Date(s.timestamp), 'yyyy-MM-dd');
        return saleDate === today;
      });

      const todaySalesTotal = todaySales.reduce((sum, sale) => sum + sale.subtotal, 0);
      const todayProfitTotal = todaySales.reduce((sum, sale) => sum + sale.totalProfit, 0);
      const todayWasteTotal = waste.reduce((sum, w) => sum + w.totalLoss, 0);

      const cashTotal = todaySales.filter(s => s.paymentMethod === 'cash').reduce((sum, s) => sum + s.subtotal, 0);
      const cardTotal = todaySales.filter(s => s.paymentMethod === 'card').reduce((sum, s) => sum + s.subtotal, 0);

      const lowStock = materials.filter(m => m.currentStock < m.minStock);
      
      const suggestions: PurchaseSuggestion[] = lowStock.map(material => {
        const needed = material.targetStock - material.currentStock;
        return {
          material,
          neededQuantity: needed,
          estimatedCost: needed * material.unitCost,
        };
      });

      const cashiers = users.filter(u => u.role === 'cashier');
      const presentEmployees = attendance.filter(a => !a.checkOut).length;

      setStats({
        todaySales: todaySalesTotal,
        todayProfit: todayProfitTotal,
        todayOrders: todaySales.length,
        lowStockItems: lowStock,
        purchaseSuggestions: suggestions,
        todayWaste: todayWasteTotal,
        presentEmployees,
        totalEmployees: cashiers.length,
        paymentMethods: { cash: cashTotal, card: cardTotal }
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
    // Auto-refresh every 2 minutes
    const interval = setInterval(loadStats, 120000);
    return () => clearInterval(interval);
  }, []);

  // Sample data for charts
  const chartData = [
    { name: 'السبت', sales: 450, orders: 12 },
    { name: 'الأحد', sales: 380, orders: 10 },
    { name: 'الاثنين', sales: 520, orders: 15 },
    { name: 'الثلاثاء', sales: 490, orders: 14 },
    { name: 'الأربعاء', sales: 610, orders: 18 },
    { name: 'الخميس', sales: 720, orders: 22 },
    { name: 'الجمعة', sales: stats.todaySales, orders: stats.todayOrders },
  ];

  const profitData = [
    { name: 'صافي الربح', value: stats.todayProfit - stats.todayWaste },
    { name: 'الهالك', value: stats.todayWaste },
    { name: 'التكلفة التشغيلية', value: stats.todaySales - stats.todayProfit },
  ];

  const COLORS = ['#10b981', '#ef4444', '#0B69FF'];

  const netProfit = stats.todayProfit - stats.todayWaste;
  const profitMargin = stats.todaySales > 0 ? ((stats.todayProfit / stats.todaySales) * 100) : 0;

  return (
    <div className={`${isMobile ? 'p-4' : 'p-8'} bg-gray-50 min-h-screen font-sans`} dir="rtl">
      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">لوحة التحكم</h1>
          <div className="flex items-center text-gray-500 text-sm">
             <Calendar className="w-4 h-4 ml-2" />
             <span>{new Date().toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-xs text-gray-400">
            آخر تحديث: {new Date().toLocaleTimeString('ar-EG')}
          </p>
          <Button 
            onClick={loadStats} 
            variant="outline" 
            size="sm"
            disabled={loading}
            className="bg-white hover:bg-gray-100 border-gray-200"
          >
            <RefreshCw className={`ml-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            تحديث البيانات
          </Button>
        </div>
      </div>

      {/* Primary Stats - Row 1 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="مبيعات اليوم"
          value={`${(stats.todaySales || 0).toFixed(2)} ج.م`}
          subtitle={`إجمالي ${stats.todayOrders || 0} طلبات`}
          icon={DollarSign}
          color="#0B69FF"
          trend={12}
        />
        <PaymentStatsCard 
           cashTotal={stats.paymentMethods?.cash || 0} 
           cardTotal={stats.paymentMethods?.card || 0} 
        />
        <StatCard
          title="صافي الربح"
          value={`${netProfit.toFixed(2)} ج.م`}
          subtitle={`بعد خصم هالك ${stats.todayWaste.toFixed(2)} ج.م`}
          icon={netProfit >= 0 ? TrendingUp : TrendingDown}
          color={netProfit >= 0 ? '#10b981' : '#ef4444'}
        />
        <StatCard
          title="نشاط الموظفين"
          value={`${stats.presentEmployees}/${stats.totalEmployees}`}
          subtitle="موظف متواجد الآن"
          icon={Users}
          color="#FFB800"
        />
      </div>

      {/* Charts Section - Desktop Only */}
      {!isMobile && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Sales Chart (Large) */}
          <Card className="lg:col-span-2 shadow-sm">
            <CardHeader>
              <CardTitle>تحليل المبيعات الأسبوعية</CardTitle>
              <CardDescription>مقارنة أداء المبيعات خلال الأيام السبعة الماضية</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[320px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0B69FF" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#0B69FF" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <CartesianGrid vertical={false} stroke="#f0f0f0" />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                    <Area type="monotone" dataKey="sales" stroke="#0B69FF" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Profit Distribution */}
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>توزيع الإيرادات</CardTitle>
              <CardDescription>تحليل هوامش الربح والتكاليف</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[250px] w-full min-w-0 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={profitData}
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {profitData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center Text */}
                <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                    <span className="text-3xl font-bold text-gray-800">{profitMargin.toFixed(0)}%</span>
                    <span className="text-xs text-gray-500">هامش الربح</span>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                 {profitData.map((entry, index) => (
                    <div key={index} className="flex justify-between items-center text-sm">
                       <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                          <span className="text-gray-600">{entry.name}</span>
                       </div>
                       <span className="font-semibold">{(entry.value || 0).toFixed(0)} ج.م</span>
                    </div>
                 ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Alerts and Suggestions Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AlertCard items={stats.lowStockItems} type="stock" />
        <PurchaseSuggestionsCard suggestions={stats.purchaseSuggestions} />
      </div>
    </div>
  );
}