import { MainLayout } from "@/components/Layout/MainLayout";
import { AttendanceManagement } from "@/components/Attendance/AttendanceManagement";

export default function AttendancePage() {
  return (
    <MainLayout 
      title="إدارة الحضور" 
      description="تسجيل ومتابعة حضور الطلاب"
      data-testid="attendance-page"
    >
      <AttendanceManagement />
    </MainLayout>
  );
}
