import { MainLayout } from "@/components/Layout/MainLayout";
import { StudentsList } from "@/components/Students/StudentsList";

export default function StudentsPage() {
  return (
    <MainLayout title="إدارة الطلاب" description="عرض وإدارة الطلاب المسجلين في المدارس">
      <StudentsList />
    </MainLayout>
  );
}
