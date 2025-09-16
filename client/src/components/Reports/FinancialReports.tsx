import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DollarSign, TrendingUp, AlertCircle, Download, Calendar, CreditCard } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

interface FinancialReportData {
  summary: {
    totalRevenue: number;
    pendingAmount: number;
    overdueAmount: number;
    totalStudents: number;
    collectionRate: number;
  };
  periodRevenue: Array<{
    _id: string;
    totalAmount: number;
    count: number;
  }>;
  paymentMethods: Array<{
    _id: { status: string; method: string; subscriptionType: string };
    count: number;
    totalAmount: number;
  }>;
  subscriptionTypes: Array<{
    _id: { status: string; method: string; subscriptionType: string };
    count: number;
    totalAmount: number;
  }>;
  outstandingPayments: Array<{
    id: string;
    receiptNumber: string;
    student: string;
    studentId: string;
    amount: number;
    dueDate: string;
    status: string;
    daysPastDue: number;
  }>;
  revenueBySchool: Array<{
    _id: string;
    schoolName: string;
    totalRevenue: number;
    paidAmount: number;
    pendingAmount: number;
    overdueAmount: number;
    paymentCount: number;
  }>;
}

const methodLabels = {
  cash: "نقدي",
  transfer: "تحويل بنكي",
  check: "شيك"
};

const subscriptionLabels = {
  monthly: "شهري",
  quarterly: "فصلي"
};

const statusLabels = {
  paid: "مدفوع",
  pending: "معلق",
  overdue: "متأخر",
  cancelled: "ملغي"
};

export const FinancialReports = () => {
  const { user } = useAuth();
  const [selectedSchool, setSelectedSchool] = useState<string>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [period, setPeriod] = useState<string>("month");

  const { data: financialData, isLoading } = useQuery<FinancialReportData>({
    queryKey: ["/api/reports/financial", selectedSchool, startDate, endDate, period],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedSchool !== "all") params.append("schoolId", selectedSchool);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      if (period) params.append("period", period);
      
      const token = localStorage.getItem("auth_token");
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      
      const response = await fetch(`/api/reports/financial?${params.toString()}`, {
        headers,
        credentials: "include",
      });
      
      if (!response.ok) {
        const text = (await response.text()) || response.statusText;
        throw new Error(`${response.status}: ${text}`);
      }
      
      return response.json();
    },
  });

  const { data: schools } = useQuery<Array<{id: string, name: string}>>({
    queryKey: ["/api/schools"],
    enabled: user?.role === "president",
  });

  const handleExport = () => {
    if (!financialData) {
      console.log("No data to export");
      return;
    }

    // Generate CSV content with Arabic-friendly encoding
    const csvSections = [];

    // Summary section
    csvSections.push("ملخص التقارير المالية");
    csvSections.push("البيان,القيمة");
    csvSections.push(`"إجمالي الإيرادات",${financialData.summary?.totalRevenue || 0}`);
    csvSections.push(`"المبالغ المعلقة",${financialData.summary?.pendingAmount || 0}`);
    csvSections.push(`"المبالغ المتأخرة",${financialData.summary?.overdueAmount || 0}`);
    csvSections.push(`"إجمالي الطلاب",${financialData.summary?.totalStudents || 0}`);
    csvSections.push(`"معدل التحصيل %",${financialData.summary?.collectionRate?.toFixed(1) || 0}`);
    csvSections.push("");

    // Outstanding payments section
    if (financialData.outstandingPayments && financialData.outstandingPayments.length > 0) {
      csvSections.push("المدفوعات المتأخرة والمعلقة");
      csvSections.push("رقم الإيصال,الطالب,رقم الطالب,المبلغ,تاريخ الاستحقاق,الحالة,أيام التأخير");
      financialData.outstandingPayments.forEach(payment => {
        const status = statusLabels[payment.status as keyof typeof statusLabels] || payment.status;
        csvSections.push([
          `"${payment.receiptNumber}"`,
          `"${payment.student}"`,
          `"${payment.studentId}"`,
          payment.amount,
          `"${payment.dueDate}"`,
          `"${status}"`,
          payment.daysPastDue || 0
        ].join(','));
      });
      csvSections.push("");
    }

    // Revenue by school section
    if (financialData.revenueBySchool && financialData.revenueBySchool.length > 0) {
      csvSections.push("الإيرادات حسب المدرسة");
      csvSections.push("المدرسة,إجمالي الإيرادات,المبلغ المدفوع,المبلغ المعلق,المبلغ المتأخر,عدد الدفعات");
      financialData.revenueBySchool.forEach(school => {
        csvSections.push([
          `"${school.schoolName}"`,
          school.totalRevenue,
          school.paidAmount,
          school.pendingAmount,
          school.overdueAmount,
          school.paymentCount
        ].join(','));
      });
    }

    // Add UTF-8 BOM for Excel compatibility with Arabic
    const csvContent = '\uFEFF' + csvSections.join('\n');
    
    // Create and download CSV file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `financial_reports_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-8 bg-gray-200 rounded w-3/4"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 rtl" dir="rtl">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-4">
          {user?.role === "president" && (
            <Select value={selectedSchool} onValueChange={setSelectedSchool}>
              <SelectTrigger className="w-48" data-testid="filter-school">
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

          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-40" data-testid="filter-period">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">شهري</SelectItem>
              <SelectItem value="week">أسبوعي</SelectItem>
            </SelectContent>
          </Select>
          
          <div className="flex gap-2">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="من تاريخ"
              className="w-40"
              data-testid="start-date"
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              placeholder="إلى تاريخ"
              className="w-40"
              data-testid="end-date"
            />
          </div>
        </div>

        <Button 
          onClick={handleExport} 
          variant="outline" 
          size="sm"
          data-testid="export-financial-reports"
        >
          <Download className="h-4 w-4 mr-2" />
          تصدير التقرير
        </Button>
      </div>

      {/* Summary Cards */}
      {financialData?.summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card data-testid="total-revenue">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">إجمالي الإيرادات</p>
                  <p className="text-2xl font-bold">{financialData.summary.totalRevenue.toLocaleString()} دج</p>
                </div>
                <DollarSign className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card data-testid="collection-rate">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">معدل التحصيل</p>
                  <p className="text-2xl font-bold">{financialData.summary.collectionRate.toFixed(1)}%</p>
                </div>
                <TrendingUp className="h-8 w-8 text-blue-500" />
              </div>
              <div className="mt-2">
                <Progress value={financialData.summary.collectionRate} className="h-2" />
              </div>
            </CardContent>
          </Card>

          <Card data-testid="pending-amount">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">مبالغ معلقة</p>
                  <p className="text-2xl font-bold">{financialData.summary.pendingAmount.toLocaleString()} دج</p>
                </div>
                <Calendar className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>

          <Card data-testid="overdue-amount">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">مبالغ متأخرة</p>
                  <p className="text-2xl font-bold">{financialData.summary.overdueAmount.toLocaleString()} دج</p>
                </div>
                <AlertCircle className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Charts and Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Period Revenue Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-right">اتجاه الإيرادات {period === "month" ? "الشهرية" : "الأسبوعية"}</CardTitle>
          </CardHeader>
          <CardContent>
            {financialData?.periodRevenue && financialData.periodRevenue.length > 0 ? (
              <div className="space-y-2">
                {financialData.periodRevenue.slice(-6).map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                    <span className="text-sm">{item._id}</span>
                    <div className="text-right">
                      <div className="font-medium">{item.totalAmount.toLocaleString()} دج</div>
                      <div className="text-xs text-muted-foreground">{item.count} دفعة</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                لا توجد بيانات إيرادات للفترة المحددة
              </p>
            )}
          </CardContent>
        </Card>

        {/* Payment Methods */}
        <Card>
          <CardHeader>
            <CardTitle className="text-right">طرق الدفع</CardTitle>
          </CardHeader>
          <CardContent>
            {financialData?.paymentMethods && financialData.paymentMethods.length > 0 ? (
              <div className="space-y-3">
                {financialData.paymentMethods.map((method, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      <span>{methodLabels[method._id.method as keyof typeof methodLabels] || method._id.method}</span>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{method.totalAmount.toLocaleString()} دج</div>
                      <div className="text-xs text-muted-foreground">{method.count} دفعة</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                لا توجد بيانات طرق دفع
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Outstanding Payments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-right">
            <AlertCircle className="h-5 w-5 text-red-500" />
            المدفوعات المتأخرة والمعلقة
          </CardTitle>
        </CardHeader>
        <CardContent>
          {financialData?.outstandingPayments && financialData.outstandingPayments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">رقم الإيصال</TableHead>
                  <TableHead className="text-right">الطالب</TableHead>
                  <TableHead className="text-right">المبلغ</TableHead>
                  <TableHead className="text-right">تاريخ الاستحقاق</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">أيام التأخير</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {financialData.outstandingPayments.map((payment, index) => (
                  <TableRow key={payment.id} data-testid={`outstanding-payment-${index}`}>
                    <TableCell className="font-medium">{payment.receiptNumber}</TableCell>
                    <TableCell>
                      <div>
                        <div>{payment.student}</div>
                        <div className="text-sm text-muted-foreground">{payment.studentId}</div>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{payment.amount.toLocaleString()} دج</TableCell>
                    <TableCell>
                      {format(new Date(payment.dueDate), "dd/MM/yyyy", { locale: ar })}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={payment.status === "overdue" ? "destructive" : "secondary"}
                      >
                        {statusLabels[payment.status as keyof typeof statusLabels]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {payment.status === "overdue" ? (
                        <Badge variant="destructive">{payment.daysPastDue} يوم</Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              لا توجد مدفوعات متأخرة أو معلقة 🎉
            </p>
          )}
        </CardContent>
      </Card>

      {/* Revenue by School (Presidents only) */}
      {user?.role === "president" && financialData?.revenueBySchool && financialData.revenueBySchool.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-right">الإيرادات حسب المدرسة</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">المدرسة</TableHead>
                  <TableHead className="text-right">إجمالي الإيرادات</TableHead>
                  <TableHead className="text-right">مدفوع</TableHead>
                  <TableHead className="text-right">معلق</TableHead>
                  <TableHead className="text-right">متأخر</TableHead>
                  <TableHead className="text-right">عدد الدفعات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {financialData.revenueBySchool.map((school, index) => (
                  <TableRow key={school._id} data-testid={`school-revenue-${index}`}>
                    <TableCell className="font-medium">{school.schoolName}</TableCell>
                    <TableCell className="font-medium">{school.totalRevenue.toLocaleString()} دج</TableCell>
                    <TableCell className="text-green-600">{school.paidAmount.toLocaleString()} دج</TableCell>
                    <TableCell className="text-yellow-600">{school.pendingAmount.toLocaleString()} دج</TableCell>
                    <TableCell className="text-red-600">{school.overdueAmount.toLocaleString()} دج</TableCell>
                    <TableCell>{school.paymentCount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};