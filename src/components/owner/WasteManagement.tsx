import { useState, useEffect } from 'react';
import { Waste, RawMaterial, User } from '../../types';
import { getWaste, getMaterials, addWaste } from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Trash2, AlertTriangle, TrendingDown, Plus, Package } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { formatDate, formatDateTime } from '../../lib/dateUtils';

export default function WasteManagement({ currentUser }: { currentUser: User }) {
  const [waste, setWaste] = useState<Waste[]>([]);
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [showDialog, setShowDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    materialId: '',
    quantity: 0,
    reason: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [wasteData, materialsData] = await Promise.all([
        getWaste(),
        getMaterials()
      ]);
      setWaste(wasteData);
      setMaterials(materialsData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('فشل تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const material = materials.find(m => m.id === formData.materialId);
    if (!material) {
      toast.error('الرجاء اختيار المادة');
      return;
    }

    if (formData.quantity <= 0) {
      toast.error('الرجاء إدخال كمية صحيحة');
      return;
    }

    if (formData.quantity > material.currentStock) {
       // We allow waste even if stock is low, but warn
       toast.warning('تحذير: الكمية أكبر من المخزون المسجل');
    }

    const now = new Date();
    const wasteRecord: Waste = {
      id: `waste-${Date.now()}`,
      materialId: material.id,
      materialName: material.name,
      quantity: formData.quantity,
      unit: material.unit,
      unitCost: material.unitCost,
      totalLoss: formData.quantity * material.unitCost,
      reason: formData.reason,
      reportedBy: currentUser.fullName,
      reportedById: currentUser.id,
      timestamp: now,
      date: formatDate(now, 'yyyy-MM-dd'),
    };

    try {
      await addWaste(wasteRecord);
      
      // Update local state immediately for better UX
      setWaste(prev => [...prev, wasteRecord]);
      // Also update material stock locally so we don't need full reload
      setMaterials(prev => prev.map(m => 
         m.id === material.id 
            ? { ...m, currentStock: m.currentStock - formData.quantity } 
            : m
      ));

      toast.success('تم تسجيل الهالك وخصمه من المخزون');
      setFormData({ materialId: '', quantity: 0, reason: '' });
      setShowDialog(false);
    } catch (error) {
      console.error('Error adding waste:', error);
      toast.error('فشل تسجيل الهالك');
    }
  };

  const getTodayStats = () => {
    const today = formatDate(new Date(), 'yyyy-MM-dd');
    const todayWaste = waste.filter(w => w.date === today);
    
    const totalLoss = todayWaste.reduce((sum, w) => sum + w.totalLoss, 0);
    const totalItems = todayWaste.length;
    
    return { totalLoss, totalItems };
  };

  const getMonthStats = () => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const monthWaste = waste.filter(w => {
      const date = new Date(w.date);
      return date >= monthStart;
    });
    
    const totalLoss = monthWaste.reduce((sum, w) => sum + w.totalLoss, 0);
    const totalItems = monthWaste.length;
    
    return { totalLoss, totalItems };
  };

  const getMostWastedMaterials = () => {
    const materialWaste = new Map<string, { name: string; totalLoss: number; count: number }>();
    
    waste.forEach(w => {
      const existing = materialWaste.get(w.materialId) || { name: w.materialName, totalLoss: 0, count: 0 };
      existing.totalLoss += w.totalLoss;
      existing.count += 1;
      materialWaste.set(w.materialId, existing);
    });
    
    return Array.from(materialWaste.values())
      .sort((a, b) => b.totalLoss - a.totalLoss)
      .slice(0, 5);
  };

  const todayStats = getTodayStats();
  const monthStats = getMonthStats();
  const mostWasted = getMostWastedMaterials();

  return (
    <div className="p-6 bg-gray-50 min-h-screen" dir="rtl">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="mb-2 text-2xl font-bold">إدارة الهالك والتلف</h1>
          <p className="text-sm text-gray-600">تسجيل ومتابعة المواد التالفة وتأثيرها المالي</p>
        </div>
        <Button onClick={() => setShowDialog(true)} className="bg-red-600 hover:bg-red-700 text-white gap-2">
          <Trash2 className="h-4 w-4" />
          تسجيل هالك جديد
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="border-l-4 border-l-red-500 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-gray-500">
              <TrendingDown className="h-4 w-4" />
              خسائر اليوم
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{(todayStats.totalLoss || 0).toFixed(2)} ج.م</div>
            <p className="text-xs text-gray-600 mt-1">{todayStats.totalItems || 0} عملية تسجيل</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-gray-500">
              <TrendingDown className="h-4 w-4" />
              خسائر الشهر
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{(monthStats.totalLoss || 0).toFixed(2)} ج.م</div>
            <p className="text-xs text-gray-600 mt-1">{monthStats.totalItems || 0} عملية تسجيل</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-gray-500">
              <Trash2 className="h-4 w-4" />
              إجمالي السجلات
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{waste.length}</div>
            <p className="text-xs text-gray-500 mt-1">سجل تراكمي</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-gray-500">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              الأكثر هدراً
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm font-medium truncate">
              {mostWasted[0] ? mostWasted[0].name : 'لا توجد بيانات'}
            </div>
            {mostWasted[0] && (
               <div className="text-xs text-red-500 mt-1">خسارة {mostWasted[0].totalLoss.toFixed(0)} ج.م</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Waste Records Table */}
        <Card className="lg:col-span-2 border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-gray-400" />
              سجل العمليات
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-[500px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/50">
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">المادة</TableHead>
                    <TableHead className="text-right">الكمية المهدرة</TableHead>
                    <TableHead className="text-right">قيمة الخسارة</TableHead>
                    <TableHead className="text-right">السبب</TableHead>
                    <TableHead className="text-right">المسجل</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {waste.length === 0 ? (
                     <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-gray-400">
                           لا يوجد سجلات هالك حتى الآن
                        </TableCell>
                     </TableRow>
                  ) : (
                     waste.slice().reverse().map(record => (
                        <TableRow key={record.id} className="hover:bg-gray-50">
                          <TableCell className="text-sm font-medium">
                            {formatDateTime(record.timestamp)}
                          </TableCell>
                          <TableCell>{record.materialName}</TableCell>
                          <TableCell>
                            <span className="font-bold text-gray-700">{record.quantity}</span> <span className="text-xs text-gray-500">{record.unit}</span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="bg-red-50 text-red-700 border-red-100 font-mono">
                              {record.totalLoss.toFixed(2)} ج.م
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-gray-600 max-w-[200px] truncate">
                            {record.reason}
                          </TableCell>
                          <TableCell className="text-xs text-gray-500">{record.reportedBy}</TableCell>
                        </TableRow>
                      ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Most Wasted Materials */}
        <Card className="border-0 shadow-sm h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-5 w-5 text-[#FFB800]" />
              تحليل الهالك (Top 5)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mostWasted.length === 0 ? (
                 <div className="text-center text-gray-400 py-4">لا توجد بيانات للتحليل</div>
              ) : (
                 mostWasted.map((item, index) => (
                   <div key={index} className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                     <div className="flex justify-between items-start mb-2">
                       <div>
                         <div className="font-bold text-gray-800 text-sm">{item.name}</div>
                         <div className="text-xs text-gray-500 mt-0.5">{item.count} عمليات تسجيل</div>
                       </div>
                       <div className="text-right">
                          <div className="font-bold text-red-600 text-sm">{item.totalLoss.toFixed(1)} ج.م</div>
                       </div>
                     </div>
                     <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2 overflow-hidden">
                       <div
                         className="bg-red-500 h-full rounded-full"
                         style={{
                           width: `${(item.totalLoss / mostWasted[0].totalLoss) * 100}%`
                         }}
                       />
                     </div>
                   </div>
                 ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Waste Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent dir="rtl" className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
               <Trash2 className="h-5 w-5 text-red-600" />
               تسجيل هالك جديد
            </DialogTitle>
            <DialogDescription>سيتم خصم الكمية المسجلة من المخزون مباشرة</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5 mt-2">
            <div className="space-y-2">
              <Label htmlFor="material" className="font-semibold">المادة الخام</Label>
              <Select
                value={formData.materialId}
                onValueChange={(value) => setFormData({ ...formData, materialId: value })}
              >
                <SelectTrigger className="h-11 bg-gray-50">
                  <SelectValue placeholder="بحث عن مادة..." />
                </SelectTrigger>
                <SelectContent>
                  {materials.map(material => (
                    <SelectItem key={material.id} value={material.id}>
                      <div className="flex justify-between w-full min-w-[300px]">
                         <span>{material.name}</span>
                         <span className="text-gray-400 text-xs">متاح: {material.currentStock} {material.unit}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {formData.materialId && (
              <div className="flex items-center gap-4 p-3 bg-blue-50/50 rounded-lg border border-blue-100 text-sm">
                <Package className="h-8 w-8 text-blue-400 bg-white rounded-full p-1.5 shadow-sm" />
                <div className="flex-1">
                   <div className="flex justify-between mb-1">
                      <span className="text-gray-500">المخزون الحالي</span>
                      <span className="font-bold">{materials.find(m => m.id === formData.materialId)?.currentStock} {materials.find(m => m.id === formData.materialId)?.unit}</span>
                   </div>
                   <div className="flex justify-between">
                      <span className="text-gray-500">تكلفة الوحدة</span>
                      <span className="font-medium">{materials.find(m => m.id === formData.materialId)?.unitCost.toFixed(2)} ج.م</span>
                   </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                 <Label htmlFor="quantity">الكمية المهدرة</Label>
                 <Input
                   id="quantity"
                   type="number"
                   step="0.01"
                   placeholder="0.00"
                   className="h-10"
                   value={formData.quantity || ''}
                   onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                   required
                 />
               </div>
               
               <div className="space-y-2">
                  <Label>القيمة التقديرية للخسارة</Label>
                  <div className="h-10 flex items-center px-3 rounded-md bg-red-50 border border-red-100 text-red-600 font-bold">
                     {formData.materialId 
                        ? ((materials.find(m => m.id === formData.materialId)?.unitCost || 0) * formData.quantity).toFixed(2)
                        : '0.00'
                     } ج.م
                  </div>
               </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">سبب الهالك <span className="text-red-500">*</span></Label>
              <Textarea
                id="reason"
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                placeholder="اشرح سبب التلف (انتهاء صلاحية، سوء تخزين، كسر...)"
                required
                className="resize-none"
                rows={3}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" className="flex-1 bg-red-600 hover:bg-red-700 h-11 text-base shadow-md shadow-red-100">
                تأكيد وتسجيل الخسارة
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDialog(false)}
                className="px-6 h-11"
              >
                إلغاء
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}