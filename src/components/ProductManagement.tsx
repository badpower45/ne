import { useState, useEffect } from 'react';
import { Product, RecipeItem, RawMaterial } from '../types';
import { getProducts, saveSingleProduct } from '../lib/api';
import { getRawMaterials } from '../lib/storage';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import AddProductDialog from './owner/AddProductDialog';
import { Package, Plus, Edit, Search, Trash2, Save, Calculator, AlertCircle, TrendingUp, AlertTriangle, DollarSign } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner@2.0.3';
import { Label } from './ui/label';
import { Slider } from './ui/slider';

export default function ProductManagement() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Dialog States
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const prodData = await getProducts();
      setProducts(prodData);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleEditProduct = (product: Product) => {
    setSelectedProduct(product);
    setShowAddDialog(true);
  };

  const handleAddNew = () => {
    setSelectedProduct(null);
    setShowAddDialog(true);
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex justify-between items-center">
        <div>
           <h2 className="text-2xl font-bold tracking-tight text-gray-800">المنتجات والوصفات</h2>
           <p className="text-gray-500">هندسة قائمة الطعام (Menu Engineering)</p>
        </div>
        <Button onClick={handleAddNew} className="bg-[#0B69FF] gap-2">
           <Plus className="w-4 h-4" />
           منتج جديد
        </Button>
      </div>

      <div className="relative">
         <Search className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
         <Input 
            placeholder="بحث عن منتج..." 
            className="pl-4 pr-10 bg-white shadow-sm border-gray-200" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
         />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredProducts.map(product => (
           <Card key={product.id} className="overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all group">
              <div className="aspect-video bg-gray-100 relative overflow-hidden">
                 {product.imageUrl ? (
                    <ImageWithFallback src={product.imageUrl} alt={product.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                 ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                       <Package className="w-12 h-12" />
                    </div>
                 )}
                 <div className="absolute top-2 right-2">
                    <Badge className="bg-white/90 text-black hover:bg-white backdrop-blur-sm shadow-sm">{product.category}</Badge>
                 </div>
              </div>
              
              <CardContent className="p-4">
                 <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg text-gray-800 line-clamp-1">{product.name}</h3>
                    <span className="font-bold text-[#0B69FF]">{product.price} ج.م</span>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-2 text-sm text-gray-500 mb-4 bg-gray-50 p-2 rounded-lg border border-gray-100">
                    <div>
                       <span className="block text-xs text-gray-400">التكلفة</span>
                       <span className="font-medium text-gray-700">{product.cost.toFixed(1)}</span>
                    </div>
                    <div>
                       <span className="block text-xs text-gray-400">الربح</span>
                       <span className={`font-medium ${product.profit > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {product.profit.toFixed(1)}
                       </span>
                    </div>
                 </div>

                 <Button 
                    className="w-full bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:text-[#0B69FF] hover:border-[#0B69FF]/30 transition-all shadow-sm"
                    onClick={() => handleEditProduct(product)}
                 >
                    <Edit className="w-4 h-4 ml-2" />
                    تعديل الوصفة / البيانات
                 </Button>
              </CardContent>
           </Card>
        ))}
      </div>

      {/* Unified Add/Edit Dialog */}
      <AddProductDialog
        isOpen={showAddDialog}
        onClose={() => setShowAddDialog(false)}
        onSuccess={loadData}
        productToEdit={selectedProduct}
      />
    </div>
  );
}