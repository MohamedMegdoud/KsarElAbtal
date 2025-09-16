import { MainLayout } from "@/components/Layout/MainLayout";
import { ReportsManagement } from "@/components/Reports/ReportsManagement";

export default function ReportsPage() {
  return (
    <MainLayout title="التقارير" description="إنشاء وعرض التقارير التفصيلية">
      <ReportsManagement />
    </MainLayout>
  );
}
