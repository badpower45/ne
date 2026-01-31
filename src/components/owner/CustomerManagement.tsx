import { useState, useEffect } from 'react';
import { Customer } from '../../types';
import { getCustomers } from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Badge } from '../ui/badge';
import { Search, User, Star, Phone, Calendar, Download } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import * as XLSX from 'xlsx';

export default function CustomerManagement() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    loadCustomers();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const lower = searchQuery.toLowerCase();
      setFilteredCustomers(
        customers.filter(
          (c) =>
            c.name.toLowerCase().includes(lower) || c.phone.includes(lower)
        )
      );
    } else {
      setFilteredCustomers(customers);
    }
  }, [searchQuery, customers]);

  const loadCustomers = async () => {
    try {
      const data = await getCustomers();
      // Sort by total points (VIP customers first)
      setCustomers(data.sort((a, b) => b.totalPoints - a.totalPoints));
    } catch (error) {
      console.error('Error loading customers:', error);
    }
  };

  const exportToExcel = () => {
    const data = filteredCustomers.map(c => ({
      'الاسم': c.name,
      'رقم الهاتف': c.phone,
      'النقاط': c.totalPoints,
      'إجمالي المشتريات': c.totalSpent,
      'عدد الزيارات': c.visitCount,
      'آخر زيارة': c.lastVisit ? format(new Date(c.lastVisit), 'dd/MM/yyyy') : '-'
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "العملاء");
    XLSX.writeFile(wb, "customers_list.xlsx");
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-800">إدارة العملاء</h2>
          <p className="text-gray-500">سجل بيانات العملاء ونقاط الولاء</p>
        </div>
        <Button variant="outline" onClick={exportToExcel} className="gap-2">
          <Download className="w-4 h-4" />
          تصدير Excel
        </Button>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg border w-full md:w-96">
            <Search className="w-4 h-4 text-gray-400" />
            <Input
              placeholder="بحث بالاسم أو رقم الهاتف..."
              className="border-0 bg-transparent focus-visible:ring-0 h-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-right">العميل</TableHead>
                  <TableHead className="text-right">رقم الهاتف</TableHead>
                  <TableHead className="text-right">النقاط الحالية</TableHead>
                  <TableHead className="text-right">إجمالي المشتريات</TableHead>
                  <TableHead className="text-right">عدد الزيارات</TableHead>
                  <TableHead className="text-right">آخر زيارة</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCustomers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      لا يوجد عملاء مسجلين
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCustomers.map((customer) => (
                    <TableRow key={customer.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-[#0B69FF]">
                            <User className="w-4 h-4" />
                          </div>
                          {customer.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-gray-600">
                           <Phone className="w-3 h-3" />
                           <span dir="ltr">{customer.phone}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="bg-yellow-50 text-[#b38100] gap-1 border-yellow-200">
                          <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" />
                          {customer.totalPoints}
                        </Badge>
                      </TableCell>
                      <TableCell>{customer.totalSpent.toLocaleString()} ج.م</TableCell>
                      <TableCell>{customer.visitCount}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-gray-500 text-sm">
                           <Calendar className="w-3 h-3" />
                           {customer.lastVisit ? format(new Date(customer.lastVisit), 'dd MMMM yyyy', { locale: ar }) : '-'}
                        </div>
                      </TableCell>
                      <TableCell>
                        {customer.totalPoints > 1000 ? (
                           <Badge className="bg-[#0B69FF]">VIP</Badge>
                        ) : (
                           <Badge variant="outline" className="text-gray-500">عادي</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}