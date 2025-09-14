import { MainLayout } from "@/components/Layout/MainLayout";
import TeachersList from "@/components/Teachers/TeachersList";

export default function TeachersPage() {
  return (
    <MainLayout title="إدارة المعلمين" description="عرض وإدارة المعلمين في المدارس">
      <TeachersList />
    </MainLayout>
  );
}
