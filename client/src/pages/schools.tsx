import { MainLayout } from "@/components/Layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SchoolsPage() {
  return (
    <MainLayout title="إدارة المدارس" description="عرض وإدارة المدارس القرآنية">
      <Card>
        <CardHeader>
          <CardTitle>المدارس القرآنية</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12" data-testid="schools-placeholder">
            <p className="text-muted-foreground">
              قريباً - صفحة إدارة المدارس قيد التطوير
            </p>
          </div>
        </CardContent>
      </Card>
    </MainLayout>
  );
}
