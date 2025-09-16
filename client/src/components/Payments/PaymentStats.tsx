import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DollarSign, TrendingUp, Users, AlertCircle, Download } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface PaymentStatsData {
  totalPayments: number;
  totalRevenue: number;
  monthlyRevenue: number;
  paidStudents: number;
  pendingStudents: number;
  overdueStudents: number;
  collectionRate: number;
  monthlyGrowth: number;
  recentPayments: Array<{
    id: string;
    studentName: string;
    amount: number;
    date: string;
    status: string;
    subscriptionType: string;
  }>;
  overduePayments: Array<{
    id: string;
    studentName: string;
    amount: number;
    dueDate: string;
    daysPastDue: number;
  }>;
}

export const PaymentStats = () => {
  const { user } = useAuth();
  const [selectedSchool, setSelectedSchool] = useState<string>("all");
  const [dateRange, setDateRange] = useState<string>("this-month");

  const { data: stats, isLoading } = useQuery<PaymentStatsData>({
    queryKey: ["/api/payments/stats", selectedSchool, dateRange],
  });

  const { data: schools } = useQuery<Array<{id: string, name: string}>>({
    queryKey: ["/api/schools"],
    enabled: user?.role === "president",
  });

  const handleExport = () => {
    // Export functionality to be implemented
    console.log("Exporting payment stats...");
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
          
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-40" data-testid="filter-date">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="this-week">هذا الأسبوع</SelectItem>
              <SelectItem value="this-month">هذا الشهر</SelectItem>
              <SelectItem value="this-quarter">هذا الفصل</SelectItem>
              <SelectItem value="this-year">هذا العام</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button 
          onClick={handleExport} 
          variant="outline" 
          size="sm"
          data-testid="export-payments"
        >
          <Download className="h-4 w-4 mr-2" />
          تصدير التقرير
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card data-testid="card-total-revenue">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">إجمالي الإيرادات</p>
                <p className="text-2xl font-bold">{stats?.totalRevenue?.toLocaleString() || 0} دج</p>
              </div>
              <DollarSign className="h-8 w-8 text-green-500" />
            </div>
            <div className="mt-2">
              <Badge variant="outline">{stats?.totalPayments || 0} دفعة</Badge>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-monthly-revenue">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">إيرادات الشهر</p>
                <p className="text-2xl font-bold">{stats?.monthlyRevenue?.toLocaleString() || 0} دج</p>
              </div>
              <TrendingUp className="h-8 w-8 text-blue-500" />
            </div>
            <div className="mt-2">
              <span className="text-sm text-muted-foreground">
                {stats?.monthlyGrowth > 0 ? '+' : ''}{stats?.monthlyGrowth || 0}% من الشهر الماضي
              </span>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-collection-rate">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">معدل التحصيل</p>
                <p className="text-2xl font-bold">{stats?.collectionRate || 0}%</p>
              </div>
              <Users className="h-8 w-8 text-orange-500" />
            </div>
            <div className="mt-2">
              <Progress value={stats?.collectionRate || 0} className="h-2" />
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-overdue-payments">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">مدفوعات متأخرة</p>
                <p className="text-2xl font-bold">{stats?.overdueStudents || 0}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-red-500" />
            </div>
            <div className="mt-2">
              <Badge variant="destructive">
                {stats?.pendingStudents || 0} معلق
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payment Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Payments */}
        <Card>
          <CardHeader>
            <CardTitle className="text-right">المدفوعات الأخيرة</CardTitle>
          </CardHeader>
          <CardContent>
            {stats?.recentPayments && stats.recentPayments.length > 0 ? (
              <div className="space-y-3">
                {stats.recentPayments.map((payment, index) => (
                  <div 
                    key={payment.id} 
                    className="flex items-center justify-between p-3 bg-muted rounded-lg"
                    data-testid={`recent-payment-${index}`}
                  >
                    <div>
                      <p className="font-medium">{payment.studentName}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(payment.date).toLocaleDateString('ar-DZ')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{payment.amount.toLocaleString()} دج</p>
                      <Badge 
                        variant={payment.status === "paid" ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {payment.status === "paid" ? "مدفوع" : 
                         payment.status === "pending" ? "معلق" : "متأخر"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                لا توجد مدفوعات حديثة
              </p>
            )}
          </CardContent>
        </Card>

        {/* Overdue Payments */}
        <Card>
          <CardHeader>
            <CardTitle className="text-right flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              مدفوعات متأخرة
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats?.overduePayments && stats.overduePayments.length > 0 ? (
              <div className="space-y-3">
                {stats.overduePayments.map((payment, index) => (
                  <div 
                    key={payment.id} 
                    className="flex items-center justify-between p-3 border border-red-200 rounded-lg"
                    data-testid={`overdue-payment-${index}`}
                  >
                    <div>
                      <p className="font-medium">{payment.studentName}</p>
                      <p className="text-sm text-red-600">
                        متأخر {payment.daysPastDue} يوم
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-red-600">{payment.amount.toLocaleString()} دج</p>
                      <p className="text-xs text-muted-foreground">
                        استحقاق: {new Date(payment.dueDate).toLocaleDateString('ar-DZ')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                لا توجد مدفوعات متأخرة 🎉
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="text-right">توزيع الطلاب حسب حالة الدفع</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg" data-testid="paid-students">
              <div className="text-2xl font-bold text-green-600">{stats?.paidStudents || 0}</div>
              <div className="text-sm text-green-600">طلاب مدفوعين</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded-lg" data-testid="pending-students">
              <div className="text-2xl font-bold text-yellow-600">{stats?.pendingStudents || 0}</div>
              <div className="text-sm text-yellow-600">طلاب معلقين</div>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-lg" data-testid="overdue-students">
              <div className="text-2xl font-bold text-red-600">{stats?.overdueStudents || 0}</div>
              <div className="text-sm text-red-600">طلاب متأخرين</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};