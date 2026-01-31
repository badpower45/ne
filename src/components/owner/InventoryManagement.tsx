import { useState, useEffect } from 'react';
import { RawMaterial } from '../../types';
import { getRawMaterials, updateRawMaterials } from '../../lib/storage';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Search, Plus, Store, Warehouse, ArrowLeftRight, Edit } from 'lucide-react';
import { Progress } from '../ui/progress';
import { toast } from 'sonner@2.0.3';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import StockTransferSystem from './StockTransferSystem';

export default function InventoryManagement() {
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('All');
  
  // Dialogs State
  const [showAdjustDialog, setShowAdjustDialog] = useState(false);
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  
  // Selection State
  const [selectedMaterial, setSelectedMaterial] = useState<RawMaterial | null>(null);
  const [actionAmount, setActionAmount] = useState(0);

  useEffect(() => {
    loadMaterials();
  }, []);

  const loadMaterials = () => {
    setMaterials(getRawMaterials());
  };

  // --- ACTIONS ---

  // 1. Direct Adjustment (Inventory Check/Correction)
  const handleCorrection = () => {
    if (!selectedMaterial || actionAmount === 0) return;
    
    const updated = materials.map(m => {
       if (m.id === selectedMaterial.id) {
          return { ...m, currentStock: Math.max(0, m.currentStock + actionAmount) };
       }
       return m;
    });

    updateRawMaterials(updated);
    loadMaterials();
    setShowAdjustDialog(false);
    toast.success('تم تصحيح المخزون بنجاح');
  };

  // 2. Add Purchase to Warehouse (External Stock)
  const handlePurchase = () => {
     if (!selectedMaterial || actionAmount <= 0) return;

     const updated = materials.map(m => {
        if (m.id === selectedMaterial.id) {
           return { 
              ...m, 
              externalStock: (m.externalStock || 0) + actionAmount 
           };
        }
        return m;
     });

     updateRawMaterials(updated);
     loadMaterials();
     setShowPurchaseDialog(false);
     toast.success(`تم إضافة ${actionAmount} ${selectedMaterial.unit} للمخزون الرئيسي`);
  };

  // --- HELPERS ---

  const getStockPercentage = (current: number, target: number) => {
    if (target === 0) return 0;
    return Math.min(100, Math.max(0, (current / target) * 100));
  };

  const getStockColor = (percentage: number) => {
    if (percentage < 25) return 'bg-red-500';
    if (percentage < 50) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const filteredMaterials = materials.filter(m => {
    const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterType === 'All' || m.category === filterType;
    return matchesSearch && matchesFilter;
  });

  const categories = ['All', ...Array.from(new Set(materials.map(m => m.category || 'Other')))];

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex justify-between items-center">
        <div>
           <h2 className="text-2xl font-bold tracking-tight text-gray-800">إدارة المخزون والمستودعات</h2>
           <p className="text-gray-500">مراقبة المخزون الداخلي والخارجي وإدارة التحويلات</p>
        </div>
      </div>

      <Tabs defaultValue="internal" className="w-full">
         <TabsList className="grid w-full grid-cols-3 h-12">
            <TabsTrigger value="internal" className="gap-2">
               <Store className="w-4 h-4" />
               مخزون المطعم (الداخلي)
            </TabsTrigger>
            <TabsTrigger value="external" className="gap-2">
               <Warehouse className="w-4 h-4" />
               المخزن الرئيسي (الخارجي)
            </TabsTrigger>
            <TabsTrigger value="requests" className="gap-2 relative">
               <ArrowLeftRight className="w-4 h-4" />
               نظام طلبات التحويل
            </TabsTrigger>
         </TabsList>

         {/* FILTERS BAR (Only show for inventory tabs) */}
         <TabsContent value="internal" className="mt-4">
            {renderFilters()}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
               {filteredMaterials.map(material => {
                  const percent = getStockPercentage(material.currentStock, material.targetStock);
                  const isLow = material.currentStock <= material.minStock;

                  return (
                    <Card key={material.id} className="overflow-hidden border-0 shadow-sm hover:shadow-md transition-shadow group">
                      <CardHeader className="pb-2 bg-gray-50/50 border-b flex flex-row justify-between items-start space-y-0">
                         <div>
                            <CardTitle className="text-base font-bold text-gray-800">{material.name}</CardTitle>
                            <div className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                               <Badge variant="secondary" className="text-[10px] h-5 px-1 bg-white border">{material.category}</Badge>
                            </div>
                         </div>
                         <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setSelectedMaterial(material); setActionAmount(0); setShowAdjustDialog(true); }}>
                               <Edit className="w-4 h-4 text-gray-500" />
                            </Button>
                         </div>
                      </CardHeader>
                      <CardContent className="pt-4">
                         <div className="space-y-3">
                            <div className="flex justify-between items-end">
                               <div>
                                  <span className="text-2xl font-bold text-gray-900">{material.currentStock}</span>
                                  <span className="text-sm text-gray-500 mr-1">{material.unit}</span>
                               </div>
                               {isLow && (
                                  <Badge className="bg-red-100 text-red-600 border-red-200 hover:bg-red-100">مخزون منخفض</Badge>
                               )}
                            </div>
                            
                            <div className="space-y-1">
                               <div className="flex justify-between text-xs text-gray-500">
                                  <span>الحد الأدنى: {material.minStock}</span>
                                  <Progress value={percent} className="h-2 w-24" indicatorColor={getStockColor(percent)} />
                               </div>
                            </div>
                         </div>
                      </CardContent>
                    </Card>
                  );
               })}
            </div>
         </TabsContent>

         <TabsContent value="external" className="mt-4">
            {renderFilters()}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
               {filteredMaterials.map(material => (
                  <Card key={material.id} className="overflow-hidden border-0 shadow-sm hover:shadow-md transition-shadow border-t-4 border-t-purple-500">
                     <CardHeader className="pb-2 bg-purple-50/10 border-b flex flex-row justify-between items-start space-y-0">
                        <div>
                           <CardTitle className="text-base font-bold text-gray-800">{material.name}</CardTitle>
                           <p className="text-xs text-gray-500">رصيد المستودع الرئيسي</p>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600 bg-green-50 hover:bg-green-100" onClick={() => { setSelectedMaterial(material); setActionAmount(0); setShowPurchaseDialog(true); }}>
                           <Plus className="w-4 h-4" />
                        </Button>
                     </CardHeader>
                     <CardContent className="pt-4">
                        <div className="flex justify-between items-end">
                           <div>
                              <span className="text-3xl font-bold text-purple-700">{material.externalStock || 0}</span>
                              <span className="text-sm text-gray-500 mr-1">{material.unit}</span>
                           </div>
                           <Warehouse className="w-8 h-8 text-purple-100" />
                        </div>
                     </CardContent>
                  </Card>
               ))}
            </div>
         </TabsContent>

         {/* TAB 3: SYSTEM REQUESTS */}
         <TabsContent value="requests" className="mt-4">
            <StockTransferSystem />
         </TabsContent>
      </Tabs>

      {/* 1. Adjust Stock Dialog */}
      <Dialog open={showAdjustDialog} onOpenChange={setShowAdjustDialog}>
         <DialogContent dir="rtl" className="sm:max-w-[425px]">
            <DialogHeader>
               <DialogTitle>تصحيح مخزون المطعم: {selectedMaterial?.name}</DialogTitle>
               <DialogDescription>
                  يستخدم هذا الخيار لتصحيح الأخطاء في الجرد فقط.
               </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
               <div className="flex items-center justify-center gap-4">
                  <Button variant="outline" size="icon" onClick={() => setActionAmount(prev => prev - 1)}>
                     <Minus className="h-4 w-4" />
                  </Button>
                  <Input 
                     type="number" 
                     value={actionAmount} 
                     onChange={(e) => setActionAmount(Number(e.target.value))}
                     className="text-center text-lg font-bold w-32"
                  />
                  <Button variant="outline" size="icon" onClick={() => setActionAmount(prev => prev + 1)}>
                     <Plus className="h-4 w-4" />
                  </Button>
               </div>
               <div className="text-center text-sm text-gray-500">
                  سيصبح الرصيد: {(selectedMaterial?.currentStock || 0) + actionAmount} {selectedMaterial?.unit}
               </div>
               <Button onClick={handleCorrection} className="w-full">حفظ التصحيح</Button>
            </div>
         </DialogContent>
      </Dialog>

      {/* 2. Purchase Dialog (Add to Warehouse) */}
      <Dialog open={showPurchaseDialog} onOpenChange={setShowPurchaseDialog}>
         <DialogContent dir="rtl" className="sm:max-w-[425px]">
            <DialogHeader>
               <DialogTitle>شراء / توريد للمخزن الرئيسي</DialogTitle>
               <DialogDescription>
                  إضافة كميات جديدة من {selectedMaterial?.name} للمستودع.
               </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
               <div className="space-y-2">
                  <Label>الكمية الموردة ({selectedMaterial?.unit})</Label>
                  <Input 
                     type="number" 
                     value={actionAmount} 
                     onChange={(e) => setActionAmount(Number(e.target.value))}
                     className="text-lg"
                     placeholder="0"
                  />
               </div>
               <div className="text-sm bg-purple-50 p-2 rounded text-purple-700">
                  الرصيد الحالي بالمستودع: {selectedMaterial?.externalStock || 0}
                  <br/>
                  الرصيد بعد الإضافة: {(selectedMaterial?.externalStock || 0) + actionAmount}
               </div>
               <Button onClick={handlePurchase} className="w-full bg-purple-600 hover:bg-purple-700">تأكيد التوريد</Button>
            </div>
         </DialogContent>
      </Dialog>
    </div>
  );

  function renderFilters() {
      return (
         <div className="mt-4 mb-4">
            <Card className="border-0 shadow-sm">
               <CardContent className="p-4 flex gap-4">
                  <div className="relative flex-1">
                     <Search className="absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
                     <Input 
                        placeholder="بحث عن مادة..." 
                        className="pr-9 bg-gray-50 border-0"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                     />
                  </div>
                  <div className="flex gap-2">
                     {categories.map(cat => (
                        <Button
                           key={cat}
                           variant={filterType === cat ? 'default' : 'outline'}
                           onClick={() => setFilterType(cat)}
                           size="sm"
                           className={filterType === cat ? 'bg-[#0B69FF]' : ''}
                        >
                           {cat === 'All' ? 'الكل' : cat}
                        </Button>
                     ))}
                  </div>
               </CardContent>
            </Card>
         </div>
      );
  }
}

// Helper icons
function Minus(props: any) {
   return (
      <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/></svg>
   )
}