import { MainLayout } from "@/components/Layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ReportsPage() {
  return (
    <MainLayout title="التقارير" description="إنشاء وعرض التقارير التفصيلية">
      <Card>
        <CardHeader>
          <CardTitle>نظام التقارير</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12" data-testid="reports-placeholder">
            <p className="text-muted-foreground">
              قريباً - صفحة التقارير قيد التطوير
            </p>
          </div>
        </CardContent>
      </Card>
    </MainLayout>
  );
}
