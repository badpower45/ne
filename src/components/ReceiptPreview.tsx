import { useState, useEffect } from 'react';
import { Sale, SystemSettings, Customer } from '../types';
import { getSettings, getCustomers } from '../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Separator } from './ui/separator';
import { Printer, Gift, MapPin, Phone } from 'lucide-react';

interface ReceiptPreviewProps {
  sale: Sale | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function ReceiptPreview({ sale, isOpen, onClose }: ReceiptPreviewProps) {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [earnedPoints, setEarnedPoints] = useState<number>(0);

  useEffect(() => {
    const loadData = async () => {
      const currentSettings = await getSettings();
      setSettings(currentSettings);

      if (sale?.customerId) {
        const customers = await getCustomers();
        const foundCustomer = customers.find(c => c.id === sale.customerId);
        if (foundCustomer) {
          setCustomer(foundCustomer);
          // حساب النقاط المكتسبة بناءً على القيمة من الإعدادات
          const pointsPerCurrency = currentSettings.loyaltyPointsPerCurrency || 1;
          setEarnedPoints(Math.floor(sale.subtotal * pointsPerCurrency)); 
        }
      }
    };
    loadData();
  }, [sale]);

  if (!sale || !settings) return null;

  const handlePrint = () => {
    window.print();
    onClose();
  };

  const finalTotal = sale.subtotal * (1 + settings.taxRate / 100);

  return (
    <>
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print-receipt, .print-receipt * {
            visibility: visible;
          }
          .print-receipt {
            position: absolute;
            left: 0;
            top: 0;
            width: 80mm;
            background: white;
            padding: 5mm;
            margin: 0;
          }
          .no-print {
            display: none !important;
          }
          .print-receipt {
            font-family: 'Courier New', monospace;
            color: black;
          }
          .print-receipt h2 {
            font-size: 18px;
            margin-bottom: 5px;
            text-align: center;
            font-weight: bold;
          }
          .print-receipt .receipt-header {
            text-align: center;
            margin-bottom: 10px;
            border-bottom: 1px dashed #000;
            padding-bottom: 5px;
          }
          .print-receipt .receipt-item {
            display: flex;
            justify-content: space-between;
            margin: 2px 0;
            font-size: 12px;
          }
          .print-receipt .receipt-total {
            border-top: 1px dashed #000;
            margin-top: 5px;
            padding-top: 5px;
            font-weight: bold;
            font-size: 14px;
          }
          .print-receipt .receipt-footer {
            text-align: center;
            margin-top: 10px;
            border-top: 1px dashed #000;
            padding-top: 5px;
            font-size: 10px;
          }
          .print-receipt .loyalty-section {
             border: 1px solid #000;
             padding: 5px;
             margin-top: 8px;
             text-align: center;
             font-size: 11px;
             border-radius: 4px;
          }
          .print-receipt .delivery-section {
             border: 2px solid #000;
             padding: 5px;
             margin-top: 8px;
             font-size: 12px;
             border-radius: 4px;
          }
        }
      `}</style>
      
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md no-print" dir="rtl">
          <DialogHeader>
            <DialogTitle>معاينة الإيصال</DialogTitle>
            <DialogDescription>معاينة تفاصيل الإيصال قبل الطباعة</DialogDescription>
          </DialogHeader>
          
          <div className="print-receipt bg-white p-6 space-y-4 shadow-sm border" dir="rtl">
            <div className="receipt-header text-center space-y-1 border-b-2 border-dashed pb-4">
              <h2 className="text-xl font-bold">{settings.storeName || 'نظام نقطة البيع'}</h2>
              <p className="text-xs text-gray-500">
                {new Date(sale.timestamp).toLocaleString('ar-EG', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
              <div className="flex justify-between text-xs mt-2 px-2">
                 <span>رقم الفاتورة: #{sale.orderNumber || sale.id.slice(-6)}</span>
                 {sale.cashierName && <span>الكاشير: {sale.cashierName}</span>}
              </div>
              {sale.orderType === 'delivery' && (
                 <div className="text-center font-bold text-sm bg-black text-white py-1 rounded mt-2">
                    طلب توصيل (Delivery)
                 </div>
              )}
            </div>

            {/* Delivery Details Section */}
            {sale.orderType === 'delivery' && (
               <div className="delivery-section space-y-2 border-2 border-black p-3 rounded-md text-sm bg-gray-50">
                  <div className="flex items-start gap-2">
                     <span className="font-bold min-w-[50px]">العميل:</span>
                     <span>{sale.customerName}</span>
                  </div>
                  <div className="flex items-start gap-2">
                     <span className="font-bold min-w-[50px]">العنوان:</span>
                     <span className="break-words flex-1">{sale.customerAddress}</span>
                  </div>
                  <div className="flex items-start gap-2">
                     <span className="font-bold min-w-[50px]">الهاتف:</span>
                     <span className="font-mono">{sale.customerPhone}</span>
                  </div>
                  {sale.customerBackupPhone && (
                     <div className="flex items-start gap-2">
                        <span className="font-bold min-w-[50px]">آخر:</span>
                        <span className="font-mono">{sale.customerBackupPhone}</span>
                     </div>
                  )}
               </div>
            )}

            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-1 text-xs font-bold border-b pb-1">
                <div className="col-span-6">المنتج</div>
                <div className="col-span-2 text-center">الكمية</div>
                <div className="col-span-4 text-left">الإجمالي</div>
              </div>
              
              {sale.items.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-1 text-xs">
                  <div className="col-span-6">
                    <div className="font-medium truncate">{item.product.name}</div>
                  </div>
                  <div className="col-span-2 text-center">
                    x{item.quantity}
                  </div>
                  <div className="col-span-4 text-left font-medium">
                    {item.totalPrice.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>

            <Separator className="my-2" />

            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span>المجموع:</span>
                <span>{sale.subtotal.toFixed(2)} {settings.currency}</span>
              </div>
              {settings.taxRate > 0 && (
                <div className="flex justify-between text-gray-600 text-xs">
                  <span>الضريبة ({settings.taxRate}%):</span>
                  <span>{(sale.subtotal * settings.taxRate / 100).toFixed(2)} {settings.currency}</span>
                </div>
              )}
              
              <div className="receipt-total flex justify-between items-center text-base font-bold border-t border-dashed pt-2 mt-2">
                <span>الإجمالي النهائي:</span>
                <span>{finalTotal.toFixed(2)} {settings.currency}</span>
              </div>
              
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                 <span>طريقة الدفع:</span>
                 <span className="font-bold">{sale.paymentMethod === 'cash' ? 'كاش (نقدي)' : 'فيزا (بطاقة)'}</span>
              </div>
            </div>

            {/* Loyalty Section */}
            {customer && (
               <div className="loyalty-section mt-4 pt-2 border-t-2 border-dashed">
                  <div className="bg-gray-50 border border-gray-200 rounded p-2 text-center space-y-1">
                     <p className="font-bold text-xs flex items-center justify-center gap-1">
                        <Gift className="w-3 h-3" />
                        برنامج الولاء
                     </p>
                     <p className="text-xs">العميل: {customer.name}</p>
                     <div className="flex justify-between text-xs px-4 font-mono mt-1">
                        <span>نقاط الفاتورة:</span>
                        <span className="font-bold">+{earnedPoints}</span>
                     </div>
                     <div className="flex justify-between text-xs px-4 font-mono font-bold text-[#0B69FF]">
                        <span>رصيدك الحالي:</span>
                        <span>{customer.totalPoints} نقطة</span>
                     </div>
                  </div>
               </div>
            )}

            <div className="receipt-footer text-center text-xs text-gray-400 border-t-2 border-dashed pt-4 mt-4">
              <p className="mb-1 font-medium text-gray-600">{settings.receiptMessage || 'شكراً لزيارتكم'}</p>
              <p className="text-[10px]">تم إنشاء الفاتورة بواسطة نظام POS</p>
            </div>
          </div>

          <div className="flex gap-2 no-print">
            <Button onClick={handlePrint} className="flex-1 bg-[#0B69FF] hover:bg-[#0056D6] gap-2">
              <Printer className="h-4 w-4" />
              طباعة الفاتورة
            </Button>
            <Button onClick={onClose} variant="outline" className="flex-1">
              إغلاق
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}