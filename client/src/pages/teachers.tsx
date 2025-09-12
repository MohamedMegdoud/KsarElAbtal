import { MainLayout } from "@/components/Layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TeachersPage() {
  return (
    <MainLayout title="إدارة المعلمين" description="عرض وإدارة المعلمين في المدارس">
      <Card>
        <CardHeader>
          <CardTitle>المعلمون</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12" data-testid="teachers-placeholder">
            <p className="text-muted-foreground">
              قريباً - صفحة إدارة المعلمين قيد التطوير
            </p>
          </div>
        </CardContent>
      </Card>
    </MainLayout>
  );
}
