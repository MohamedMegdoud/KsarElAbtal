import { MainLayout } from "@/components/Layout/MainLayout";
import { ProgressManagement } from "@/components/Progress/ProgressManagement";

export default function ProgressPage() {
  return (
    <MainLayout title="تقدم القرآن الكريم" description="متابعة تقدم الطلاب في حفظ القرآن">
      <ProgressManagement />
    </MainLayout>
  );
}
