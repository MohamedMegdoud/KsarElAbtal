import { MainLayout } from "@/components/Layout/MainLayout";
import UsersList from "@/components/Users/UsersList";

export default function UsersPage() {
  return (
    <MainLayout title="إدارة المستخدمين" description="إنشاء وإدارة حسابات المعلمين والمديرين">
      <UsersList />
    </MainLayout>
  );
}