import { MainLayout } from "@/components/Layout/MainLayout";
import { GroupsList } from "@/components/Groups/GroupsList";

export default function GroupsPage() {
  return (
    <MainLayout>
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            إدارة المجموعات
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mt-2">
            إدارة مجموعات الطلاب ومواعيد الدروس
          </p>
        </div>
        <GroupsList />
      </div>
    </MainLayout>
  );
}