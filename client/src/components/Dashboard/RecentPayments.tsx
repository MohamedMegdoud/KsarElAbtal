import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";

export const RecentPayments = () => {
  const { data: paymentsData, isLoading } = useQuery({
    queryKey: ["/api/payments", { limit: 5, page: 1 }],
  });

  if (isLoading) {
    return (
      <Card className="shadow-sm" data-testid="recent-payments-loading">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>آخر المدفوعات</CardTitle>
            <div className="flex items-center gap-1">
              <div className="h-4 w-16 bg-muted rounded animate-pulse"></div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-right">
                  <th className="py-2 font-medium text-muted-foreground">الطالب</th>
                  <th className="py-2 font-medium text-muted-foreground">المبلغ</th>
                  <th className="py-2 font-medium text-muted-foreground">التاريخ</th>
                  <th className="py-2 font-medium text-muted-foreground">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {[...Array(4)].map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    <td className="py-3">
                      <div className="h-4 bg-muted rounded w-3/4 animate-pulse"></div>
                    </td>
                    <td className="py-3">
                      <div className="h-4 bg-muted rounded w-16 animate-pulse"></div>
                    </td>
                    <td className="py-3">
                      <div className="h-4 bg-muted rounded w-20 animate-pulse"></div>
                    </td>
                    <td className="py-3">
                      <div className="h-6 bg-muted rounded w-12 animate-pulse"></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    );
  }

  const payments = paymentsData?.payments || [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-primary text-primary-foreground";
      case "pending":
        return "bg-secondary text-secondary-foreground";
      case "overdue":
        return "bg-destructive text-destructive-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "paid":
        return "مدفوع";
      case "pending":
        return "معلق";
      case "overdue":
        return "متأخر";
      case "cancelled":
        return "ملغى";
      default:
        return status;
    }
  };

  return (
    <Card className="shadow-sm" data-testid="recent-payments">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>آخر المدفوعات</CardTitle>
          <Link href="/payments">
            <Button variant="ghost" size="sm" data-testid="view-all-payments">
              عرض الكل
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-right">
                <th className="py-2 font-medium text-muted-foreground">الطالب</th>
                <th className="py-2 font-medium text-muted-foreground">المبلغ</th>
                <th className="py-2 font-medium text-muted-foreground">التاريخ</th>
                <th className="py-2 font-medium text-muted-foreground">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-muted-foreground" data-testid="no-payments">
                    لا توجد مدفوعات حديثة
                  </td>
                </tr>
              ) : (
                payments.map((payment: any) => (
                  <tr key={payment.id} className="border-b border-border" data-testid={`payment-${payment.id}`}>
                    <td className="py-3" data-testid="payment-student">
                      {payment.studentId?.firstName} {payment.studentId?.lastName}
                    </td>
                    <td className="py-3 font-medium" data-testid="payment-amount">
                      {payment.amount?.toLocaleString()} دج
                    </td>
                    <td className="py-3 text-muted-foreground" data-testid="payment-date">
                      {new Date(payment.date).toLocaleDateString("ar-DZ")}
                    </td>
                    <td className="py-3">
                      <span 
                        className={`inline-block px-2 py-1 rounded text-xs ${getStatusColor(payment.status)}`}
                        data-testid="payment-status"
                      >
                        {getStatusText(payment.status)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
};
