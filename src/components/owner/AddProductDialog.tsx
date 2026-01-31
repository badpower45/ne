import { useState, useEffect } from 'react';
import { Product, RawMaterial, RecipeItem } from '../../types';
import { getMaterials, addMaterial, addProduct, saveSingleProduct } from '../../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Separator } from '../ui/separator';
import { Plus, Trash2, Package, Save, Calculator, DollarSign, TrendingUp, AlertTriangle, X } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { ScrollArea } from '../ui/scroll-area';

interface AddProductDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  productToEdit?: Product | null;
}

export default function AddProductDialog({ isOpen, onClose, onSuccess, productToEdit }: AddProductDialogProps) {
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [recipe, setRecipe] = useState<RecipeItem[]>([]);
  const [showAddMaterial, setShowAddMaterial] = useState(false);
  
  const [productData, setProductData] = useState({
    name: '',
    sku: '',
    barcode: '',
    price: 0,
    category: '',
  });

  const [newMaterial, setNewMaterial] = useState({
    name: '',
    unit: 'g',
    unitCost: 0,
    currentStock: 0,
    minStock: 0,
    targetStock: 0,
  });

  useEffect(() => {
    if (isOpen) {
      loadMaterials();
      if (productToEdit) {
        setProductData({
          name: productToEdit.name,
          sku: productToEdit.sku,
          barcode: productToEdit.barcode || '',
          price: productToEdit.price,
          category: productToEdit.category || '',
        });
        setRecipe(productToEdit.recipe || []);
      } else {
        resetForm();
      }
    }
  }, [isOpen, productToEdit]);

  const loadMaterials = async () => {
    try {
      const data = await getMaterials();
      setMaterials(data);
    } catch (error) {
      console.error('Error loading materials:', error);
      toast.error('فشل تحميل المواد الخام');
    }
  };

  const handleAddMaterial = async () => {
    if (!newMaterial.name || newMaterial.unitCost <= 0) {
      toast.error('الرجاء إدخال بيانات المادة بشكل صحيح');
      return;
    }

    const material: RawMaterial = {
      id: `mat-${Date.now()}`,
      ...newMaterial,
    };

    try {
      await addMaterial(material);
      setMaterials([...materials, material]);
      toast.success('تم إضافة المادة الخام بنجاح');
      setShowAddMaterial(false);
      setNewMaterial({
        name: '',
        unit: 'g',
        unitCost: 0,
        currentStock: 0,
        minStock: 0,
        targetStock: 0,
      });
    } catch (error) {
      console.error('Error adding material:', error);
      toast.error('فشل إضافة المادة الخام');
    }
  };

  const handleAddRecipeItem = () => {
    setRecipe([
      ...recipe,
      {
        materialId: '',
        materialName: '',
        quantity: 0,
        unit: '',
        unitCost: 0,
        totalCost: 0,
      },
    ]);
  };

  const handleUpdateRecipeItem = (index: number, materialId: string) => {
    const material = materials.find(m => m.id === materialId);
    if (!material) return;

    const newRecipe = [...recipe];
    newRecipe[index] = {
      ...newRecipe[index],
      materialId: material.id,
      materialName: material.name,
      unit: material.unit,
      unitCost: material.unitCost,
      totalCost: newRecipe[index].quantity * material.unitCost,
    };
    setRecipe(newRecipe);
  };

  const handleUpdateQuantity = (index: number, quantity: number) => {
    const newRecipe = [...recipe];
    newRecipe[index].quantity = quantity;
    newRecipe[index].totalCost = quantity * newRecipe[index].unitCost;
    setRecipe(newRecipe);
  };

  const handleRemoveRecipeItem = (index: number) => {
    setRecipe(recipe.filter((_, i) => i !== index));
  };

  const calculateTotalCost = () => {
    return recipe.reduce((sum, item) => sum + item.totalCost, 0);
  };

  const calculateProfit = () => {
    const rawProfit = productData.price - calculateTotalCost();
    return Math.round(rawProfit * 100) / 100;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!productData.name || productData.price <= 0) {
      toast.error('الرجاء إدخال اسم المنتج والسعر');
      return;
    }

    const validRecipe = recipe.filter(r => r.materialId && r.quantity > 0);
    // Warning instead of blocking if recipe is empty, some products might not have recipes yet
    if (validRecipe.length === 0 && recipe.length > 0) {
       toast.warning('تم حفظ المنتج بدون وصفة مكتملة');
    }

    const cost = calculateTotalCost();
    const profit = Math.round((productData.price - cost) * 100) / 100;

    const product: Product = {
      id: productToEdit ? productToEdit.id : `prod-${Date.now()}`,
      name: productData.name,
      sku: productData.sku || `SKU-${Date.now()}`,
      barcode: productData.barcode,
      cost: Number(cost.toFixed(2)),
      price: productData.price,
      profit: Number(profit.toFixed(2)),
      recipe: validRecipe,
      category: productData.category,
      isActive: true,
      imageUrl: productToEdit?.imageUrl // Preserve image if editing
    };

    try {
      if (productToEdit) {
        await saveSingleProduct(product);
        toast.success('تم تحديث المنتج بنجاح');
      } else {
        await addProduct(product);
        toast.success('تم إضافة المنتج بنجاح');
      }
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error saving product:', error);
      toast.error('فشل حفظ المنتج');
    }
  };

  const resetForm = () => {
    setProductData({
      name: '',
      sku: '',
      barcode: '',
      price: 0,
      category: '',
    });
    setRecipe([]);
  };

  const totalCost = calculateTotalCost();
  const profit = calculateProfit();
  const profitMargin = productData.price > 0 ? (profit / productData.price) * 100 : 0;
  const foodCostPercentage = productData.price > 0 ? (totalCost / productData.price) * 100 : 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[95vw] md:max-w-[90vw] lg:max-w-[1200px] w-full h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-gray-50/50" dir="rtl">
        
        {/* Header */}
        <DialogHeader className="px-6 py-4 bg-white border-b flex flex-row items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
             <div className="h-10 w-10 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-200">
                <Package className="h-6 w-6" />
             </div>
             <div>
                <DialogTitle className="text-xl font-bold text-gray-800">
                   {productToEdit ? 'تعديل بيانات المنتج والوصفة' : 'إضافة منتج جديد'}
                </DialogTitle>
                <DialogDescription className="text-gray-500">
                   {productToEdit ? `جاري التعديل على: ${productToEdit.name}` : 'إدخال البيانات الأساسية وبناء الوصفة'}
                </DialogDescription>
             </div>
          </div>
          <div className="flex gap-2">
             <Button variant="outline" onClick={onClose}>إلغاء</Button>
             <Button onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700 min-w-[120px]">
                <Save className="w-4 h-4 ml-2" />
                حفظ التغييرات
             </Button>
          </div>
        </DialogHeader>

        <div className="flex flex-1 overflow-hidden">
           
           {/* LEFT COLUMN: Product Details & Cost Summary */}
           <div className="w-1/3 min-w-[350px] max-w-[450px] bg-white border-l flex flex-col overflow-y-auto">
              <div className="p-6 space-y-6">
                 
                 {/* Basic Info Card */}
                 <div className="space-y-4">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                       <Package className="w-4 h-4 text-blue-500" />
                       البيانات الأساسية
                    </h3>
                    
                    <div className="space-y-3">
                       <div>
                          <Label className="text-xs text-gray-500 mb-1.5 block">اسم المنتج</Label>
                          <Input 
                             value={productData.name}
                             onChange={(e) => setProductData({ ...productData, name: e.target.value })}
                             className="text-lg font-bold h-12 bg-gray-50 focus:bg-white transition-colors"
                             placeholder="مثال: برجر دجاج..."
                             autoFocus
                          />
                       </div>

                       <div className="grid grid-cols-2 gap-3">
                          <div>
                             <Label className="text-xs text-gray-500 mb-1.5 block">السعر (ج.م)</Label>
                             <div className="relative">
                                <DollarSign className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
                                <Input 
                                   type="number"
                                   value={productData.price || ''}
                                   onChange={(e) => setProductData({ ...productData, price: Number(e.target.value) })}
                                   className="pr-9 font-bold text-blue-600"
                                   placeholder="0.00"
                                />
                             </div>
                          </div>
                          <div>
                             <Label className="text-xs text-gray-500 mb-1.5 block">التصنيف</Label>
                             <Input 
                                value={productData.category}
                                onChange={(e) => setProductData({ ...productData, category: e.target.value })}
                                placeholder="اختر تصنيف..."
                             />
                          </div>
                       </div>

                       <div className="grid grid-cols-2 gap-3">
                          <div>
                             <Label className="text-xs text-gray-500 mb-1.5 block">SKU</Label>
                             <Input 
                                value={productData.sku}
                                onChange={(e) => setProductData({ ...productData, sku: e.target.value })}
                                className="font-mono text-xs"
                                placeholder="Auto"
                             />
                          </div>
                          <div>
                             <Label className="text-xs text-gray-500 mb-1.5 block">الباركود</Label>
                             <Input 
                                value={productData.barcode}
                                onChange={(e) => setProductData({ ...productData, barcode: e.target.value })}
                                className="font-mono text-xs"
                             />
                          </div>
                       </div>
                    </div>
                 </div>

                 <Separator />

                 {/* Financial Stats */}
                 <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 space-y-4">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2 text-sm">
                       <TrendingUp className="w-4 h-4 text-green-600" />
                       مؤشرات الربحية
                    </h3>

                    <div className="grid grid-cols-2 gap-4">
                       <div className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                          <span className="text-xs text-gray-400 block mb-1">إجمالي التكلفة</span>
                          <span className="text-lg font-bold text-gray-700 block">{totalCost.toFixed(2)}</span>
                       </div>
                       <div className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                          <span className="text-xs text-gray-400 block mb-1">صافي الربح</span>
                          <span className={`text-lg font-bold block ${profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                             {profit.toFixed(2)}
                          </span>
                       </div>
                    </div>

                    <div className="space-y-2">
                       <div className="flex justify-between text-xs">
                          <span className="text-gray-500">نسبة التكلفة (Food Cost)</span>
                          <span className={foodCostPercentage > 35 ? "text-red-500 font-bold" : "text-green-600 font-bold"}>
                             {foodCostPercentage.toFixed(1)}%
                          </span>
                       </div>
                       <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                          <div 
                             className={`h-full transition-all duration-500 ${foodCostPercentage > 35 ? 'bg-red-500' : 'bg-green-500'}`} 
                             style={{ width: `${Math.min(100, foodCostPercentage)}%` }} 
                          />
                       </div>
                       {foodCostPercentage > 35 && (
                          <div className="flex items-start gap-2 mt-2 p-2 bg-red-50 rounded text-red-600 text-xs">
                             <AlertTriangle className="w-4 h-4 shrink-0" />
                             <span>التكلفة مرتفعة جداً مقارنة بسعر البيع. يفضل أن تكون أقل من 35%.</span>
                          </div>
                       )}
                    </div>
                 </div>

              </div>
           </div>

           {/* RIGHT COLUMN: Recipe Builder */}
           <div className="flex-1 flex flex-col bg-gray-50/50">
              <div className="p-4 border-b bg-white/50 backdrop-blur-sm flex justify-between items-center">
                 <div>
                    <h3 className="font-bold text-gray-800">مكونات الوصفة</h3>
                    <p className="text-xs text-gray-500">حدد المقادير بدقة لحساب التكلفة</p>
                 </div>
                 <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setShowAddMaterial(true)} className="gap-1 bg-white">
                       <Plus className="w-3 h-3" />
                       مادة خام جديدة
                    </Button>
                    <Button size="sm" onClick={handleAddRecipeItem} className="gap-1 bg-blue-600 hover:bg-blue-700">
                       <Plus className="w-3 h-3" />
                       إضافة مكون
                    </Button>
                 </div>
              </div>

              {/* Add Material Nested Dialog/Form */}
              {showAddMaterial && (
                 <div className="m-4 p-4 bg-white rounded-xl border border-blue-200 shadow-sm animate-in fade-in zoom-in-95 duration-200">
                    <div className="flex justify-between items-center mb-3">
                       <h4 className="font-bold text-sm text-blue-800">تعريف مادة خام جديدة</h4>
                       <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowAddMaterial(false)}>
                          <X className="w-4 h-4" />
                       </Button>
                    </div>
                    <div className="grid grid-cols-4 gap-3 items-end">
                       <div className="col-span-1">
                          <Label className="text-xs mb-1 block">اسم المادة</Label>
                          <Input size="sm" value={newMaterial.name} onChange={e => setNewMaterial({...newMaterial, name: e.target.value})} placeholder="دقيق، طماطم..." />
                       </div>
                       <div>
                          <Label className="text-xs mb-1 block">الوحدة</Label>
                          <Select value={newMaterial.unit} onValueChange={v => setNewMaterial({...newMaterial, unit: v})}>
                             <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                             <SelectContent>
                                <SelectItem value="g">جرام (g)</SelectItem>
                                <SelectItem value="ml">ملليلتر (ml)</SelectItem>
                                <SelectItem value="piece">قطعة</SelectItem>
                                <SelectItem value="kg">كيلو (kg)</SelectItem>
                                <SelectItem value="l">لتر (l)</SelectItem>
                             </SelectContent>
                          </Select>
                       </div>
                       <div>
                          <Label className="text-xs mb-1 block">تكلفة الوحدة</Label>
                          <Input type="number" size="sm" value={newMaterial.unitCost || ''} onChange={e => setNewMaterial({...newMaterial, unitCost: Number(e.target.value)})} placeholder="0.00" />
                       </div>
                       <Button size="sm" onClick={handleAddMaterial} className="bg-blue-600">حفظ المادة</Button>
                    </div>
                 </div>
              )}

              <ScrollArea className="flex-1 p-4">
                 <div className="space-y-2">
                    {recipe.length === 0 ? (
                       <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                          <Calculator className="w-12 h-12 mb-3 opacity-20" />
                          <p>لا توجد مكونات في الوصفة</p>
                          <Button variant="link" onClick={handleAddRecipeItem}>ابدأ بإضافة مكون</Button>
                       </div>
                    ) : (
                       recipe.map((item, index) => (
                          <Card key={index} className="group hover:border-blue-300 transition-colors border-dashed border-gray-300 shadow-none">
                             <CardContent className="p-3 flex items-center gap-4">
                                <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold text-xs shrink-0">
                                   {index + 1}
                                </div>
                                
                                <div className="flex-1 grid grid-cols-12 gap-4 items-center">
                                   <div className="col-span-4">
                                      <Label className="text-[10px] text-gray-400 mb-1 block">المادة الخام</Label>
                                      <Select
                                         value={item.materialId}
                                         onValueChange={(value) => handleUpdateRecipeItem(index, value)}
                                      >
                                         <SelectTrigger className="h-9 border-0 bg-gray-50 focus:ring-0 font-medium">
                                            <SelectValue placeholder="اختر..." />
                                         </SelectTrigger>
                                         <SelectContent className="max-h-60">
                                            {materials.map(material => (
                                               <SelectItem key={material.id} value={material.id}>
                                                  <span>{material.name}</span>
                                                  <span className="text-gray-400 text-xs mr-2">({material.unitCost} ج.م / {material.unit})</span>
                                               </SelectItem>
                                            ))}
                                         </SelectContent>
                                      </Select>
                                   </div>

                                   <div className="col-span-3">
                                      <Label className="text-[10px] text-gray-400 mb-1 block">الكمية ({item.unit || 'وحدة'})</Label>
                                      <Input
                                         type="number"
                                         value={item.quantity || ''}
                                         onChange={(e) => handleUpdateQuantity(index, Number(e.target.value))}
                                         className="h-9 text-center font-bold"
                                         placeholder="0"
                                      />
                                   </div>

                                   <div className="col-span-3 text-center">
                                      <Label className="text-[10px] text-gray-400 mb-1 block">التكلفة</Label>
                                      <div className="h-9 flex items-center justify-center bg-gray-50 rounded text-sm font-bold text-gray-700">
                                         {item.totalCost.toFixed(2)}
                                      </div>
                                   </div>
                                   
                                   <div className="col-span-2 flex justify-end">
                                      <Button
                                         type="button"
                                         size="icon"
                                         variant="ghost"
                                         onClick={() => handleRemoveRecipeItem(index)}
                                         className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                                      >
                                         <Trash2 className="h-4 w-4" />
                                      </Button>
                                   </div>
                                </div>
                             </CardContent>
                          </Card>
                       ))
                    )}
                 </div>
              </ScrollArea>
           </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
