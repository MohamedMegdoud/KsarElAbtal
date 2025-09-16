import { MainLayout } from "@/components/Layout/MainLayout";
import { PaymentManagement } from "@/components/Payments/PaymentManagement";

export default function PaymentsPage() {
  return (
    <MainLayout title="إدارة المدفوعات" description="متابعة وإدارة مدفوعات الطلاب">
      <PaymentManagement />
    </MainLayout>
  );
}
