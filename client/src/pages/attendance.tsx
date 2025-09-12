import { MainLayout } from "@/components/Layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AttendancePage() {
  return (
    <MainLayout title="إدارة الحضور" description="تسجيل ومتابعة حضور الطلاب">
      <Card>
        <CardHeader>
          <CardTitle>نظام الحضور</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12" data-testid="attendance-placeholder">
            <p className="text-muted-foreground">
              قريباً - صفحة إدارة الحضور قيد التطوير
            </p>
          </div>
        </CardContent>
      </Card>
    </MainLayout>
  );
}
