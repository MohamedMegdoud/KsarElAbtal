import { MainLayout } from "@/components/Layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ProgressPage() {
  return (
    <MainLayout title="تقدم القرآن الكريم" description="متابعة تقدم الطلاب في حفظ القرآن">
      <Card>
        <CardHeader>
          <CardTitle>تتبع التقدم القرآني</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12" data-testid="progress-placeholder">
            <p className="text-muted-foreground">
              قريباً - صفحة تتبع التقدم القرآني قيد التطوير
            </p>
          </div>
        </CardContent>
      </Card>
    </MainLayout>
  );
}
