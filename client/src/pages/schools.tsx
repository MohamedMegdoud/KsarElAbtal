import { MainLayout } from "@/components/Layout/MainLayout";
import { SchoolsList } from "@/components/Schools/SchoolsList";

export default function SchoolsPage() {
  return (
    <MainLayout title="إدارة المدارس" description="عرض وإدارة المدارس القرآنية">
      <SchoolsList />
    </MainLayout>
  );
}
