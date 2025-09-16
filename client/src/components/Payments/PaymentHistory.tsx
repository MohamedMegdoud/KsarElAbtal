import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Download, Filter, Calendar, CreditCard, User, X, Receipt } from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

interface PaymentEntry {
  id: string;
  receiptNumber: string;
  studentId: {
    firstName: string;
    lastName: string;
    studentId: string;
  };
  amount: number;
  method: "cash" | "transfer" | "check";
  date: string;
  status: "paid" | "pending" | "overdue" | "cancelled";
  subscriptionType: "monthly" | "quarterly";
  receiptUrl?: string;
  notes?: string;
  createdAt: string;
}

interface PaymentResponse {
  payments: PaymentEntry[];
  total: number;
  page: number;
  totalPages: number;
}

const statusLabels = {
  paid: "مدفوع",
  pending: "معلق",
  overdue: "متأخر",
  cancelled: "ملغي",
};

const statusColors = {
  paid: "default",
  pending: "secondary",
  overdue: "destructive",
  cancelled: "outline",
} as const;

const methodLabels = {
  cash: "نقدي",
  transfer: "تحويل بنكي",
  check: "شيك",
};

const subscriptionLabels = {
  monthly: "شهري",
  quarterly: "فصلي",
};

export const PaymentHistory = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedMethod, setSelectedMethod] = useState("all");
  const [selectedSchool, setSelectedSchool] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const { data: paymentData, isLoading } = useQuery<PaymentResponse>({
    queryKey: [
      "/api/payments",
      {
        page: currentPage,
        limit: 20,
        studentId: selectedStudent === "all" ? undefined : selectedStudent,
        status: selectedStatus === "all" ? undefined : selectedStatus,
        method: selectedMethod === "all" ? undefined : selectedMethod,
        startDate: dateFrom || undefined,
        endDate: dateTo || undefined,
        schoolId: user?.role === "president" ? (selectedSchool === "all" ? undefined : selectedSchool) : undefined,
      }
    ],
  });

  const { data: students } = useQuery<Array<{id: string, firstName: string, lastName: string, studentId: string}>>({
    queryKey: ["/api/students"],
  });

  const { data: schools } = useQuery<Array<{id: string, name: string}>>({
    queryKey: ["/api/schools"],
    enabled: user?.role === "president",
  });

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedStudent("all");
    setSelectedStatus("all");
    setSelectedMethod("all");
    setDateFrom("");
    setDateTo("");
    setSelectedSchool("all");
    setCurrentPage(1);
  };

  const handleExport = () => {
    // Export functionality to be implemented
    console.log("Exporting payment history...");
  };

  // Filter payments based on search query
  const filteredPayments = paymentData?.payments.filter(payment => {
    const studentName = `${payment.studentId.firstName} ${payment.studentId.lastName} ${payment.studentId.studentId}`.toLowerCase();
    const receiptNumber = payment.receiptNumber.toLowerCase();
    const query = searchQuery.toLowerCase();
    
    return studentName.includes(query) || 
           receiptNumber.includes(query) ||
           (payment.notes && payment.notes.toLowerCase().includes(query));
  });

  return (
    <div className="space-y-6 rtl" dir="rtl">
      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-right">
            <Search className="h-5 w-5" />
            البحث والفلاتر
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              type="text"
              placeholder="البحث في الطلاب، رقم الإيصال، أو الملاحظات..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="search-payments"
            />
          </div>

          {/* Filters Row 1 */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <Select value={selectedStudent} onValueChange={setSelectedStudent}>
              <SelectTrigger data-testid="filter-student">
                <SelectValue placeholder="اختر الطالب" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الطلاب</SelectItem>
                {Array.isArray(students) && students.map((student) => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.firstName} {student.lastName} ({student.studentId})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger data-testid="filter-status">
                <SelectValue placeholder="حالة الدفع" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الحالات</SelectItem>
                <SelectItem value="paid">مدفوع</SelectItem>
                <SelectItem value="pending">معلق</SelectItem>
                <SelectItem value="overdue">متأخر</SelectItem>
                <SelectItem value="cancelled">ملغي</SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedMethod} onValueChange={setSelectedMethod}>
              <SelectTrigger data-testid="filter-method">
                <SelectValue placeholder="طريقة الدفع" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الطرق</SelectItem>
                <SelectItem value="cash">نقدي</SelectItem>
                <SelectItem value="transfer">تحويل بنكي</SelectItem>
                <SelectItem value="check">شيك</SelectItem>
              </SelectContent>
            </Select>

            {user?.role === "president" && (
              <Select value={selectedSchool} onValueChange={setSelectedSchool}>
                <SelectTrigger data-testid="filter-school">
                  <SelectValue placeholder="اختر المدرسة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المدارس</SelectItem>
                  {Array.isArray(schools) && schools.map((school) => (
                    <SelectItem key={school.id} value={school.id}>
                      {school.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Date Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">من تاريخ</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                data-testid="filter-date-from"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">إلى تاريخ</label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                data-testid="filter-date-to"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              onClick={handleClearFilters}
              variant="outline"
              size="sm"
              data-testid="clear-filters"
            >
              <X className="h-4 w-4 mr-2" />
              مسح الفلاتر
            </Button>
            <Button
              onClick={handleExport}
              variant="outline"
              size="sm"
              data-testid="export-payments"
            >
              <Download className="h-4 w-4 mr-2" />
              تصدير النتائج
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Payment History Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              سجل المدفوعات
            </CardTitle>
            <div className="text-sm text-muted-foreground">
              {paymentData?.total || 0} سجل - صفحة {paymentData?.page || 1} من {paymentData?.totalPages || 1}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-16 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : filteredPayments && filteredPayments.length > 0 ? (
            <div className="space-y-4">
              <div className="-mx-4 sm:mx-0 overflow-x-auto">
                <Table className="min-w-[720px] sm:min-w-0">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم الإيصال</TableHead>
                      <TableHead className="text-right">الطالب</TableHead>
                      <TableHead className="text-right">المبلغ</TableHead>
                      <TableHead className="text-right hidden sm:table-cell">الطريقة</TableHead>
                      <TableHead className="text-right hidden md:table-cell">النوع</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right hidden lg:table-cell">التاريخ</TableHead>
                      <TableHead className="text-right">الإجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                <TableBody>
                  {filteredPayments.map((payment, index) => (
                    <TableRow key={payment.id} data-testid={`payment-row-${index}`}>
                      <TableCell>
                        <div className="sm:hidden text-xs text-muted-foreground mb-1">رقم الإيصال</div>
                        <div className="font-medium">
                          {payment.receiptNumber}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="sm:hidden text-xs text-muted-foreground mb-1">الطالب</div>
                        <div>
                          <div className="font-medium">
                            {payment.studentId.firstName} {payment.studentId.lastName}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {payment.studentId.studentId}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="sm:hidden text-xs text-muted-foreground mb-1">المبلغ</div>
                        <div className="font-medium">
                          {payment.amount.toLocaleString()} دج
                        </div>
                        <div className="sm:hidden text-sm text-muted-foreground">
                          {methodLabels[payment.method]} | {subscriptionLabels[payment.subscriptionType]}
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <span className="text-sm">
                          {methodLabels[payment.method]}
                        </span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className="text-sm">
                          {subscriptionLabels[payment.subscriptionType]}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="sm:hidden text-xs text-muted-foreground mb-1">الحالة</div>
                        <Badge variant={statusColors[payment.status]}>
                          {statusLabels[payment.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <div className="text-sm">
                          {format(new Date(payment.date), "dd/MM/yyyy", { locale: ar })}
                        </div>
                      </TableCell>
                      <TableCell>
                        {payment.receiptUrl ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(payment.receiptUrl, '_blank')}
                            data-testid={`view-receipt-${index}`}
                          >
                            <Receipt className="h-4 w-4 mr-2" />
                            عرض الإيصال
                          </Button>
                        ) : (
                          <span className="text-sm text-muted-foreground">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {paymentData && paymentData.totalPages > 1 && (
                <div className="flex items-center justify-between pt-4">
                  <div className="text-sm text-muted-foreground">
                    عرض {(paymentData.page - 1) * 20 + 1} إلى {Math.min(paymentData.page * 20, paymentData.total)} من {paymentData.total}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      variant="outline"
                      size="sm"
                      data-testid="prev-page"
                    >
                      السابق
                    </Button>
                    <Button
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={currentPage === paymentData.totalPages}
                      variant="outline"
                      size="sm"
                      data-testid="next-page"
                    >
                      التالي
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <CreditCard className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">لا توجد مدفوعات</h3>
              <p className="mt-1 text-sm text-gray-500">
                لم يتم العثور على مدفوعات تطابق المعايير المحددة.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};