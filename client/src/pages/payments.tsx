import { MainLayout } from "@/components/Layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PaymentsPage() {
  return (
    <MainLayout title="إدارة المدفوعات" description="متابعة وإدارة مدفوعات الطلاب">
      <Card>
        <CardHeader>
          <CardTitle>نظام المدفوعات</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12" data-testid="payments-placeholder">
            <p className="text-muted-foreground">
              قريباً - صفحة إدارة المدفوعات قيد التطوير
            </p>
          </div>
        </CardContent>
      </Card>
    </MainLayout>
  );
}
