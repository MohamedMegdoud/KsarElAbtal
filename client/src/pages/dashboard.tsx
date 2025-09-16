import { MainLayout } from "@/components/Layout/MainLayout";
import { MetricsCard } from "@/components/Dashboard/MetricsCard";
import { RecentStudents } from "@/components/Dashboard/RecentStudents";
import { QuranProgress } from "@/components/Dashboard/QuranProgress";
import { SchoolPerformance } from "@/components/Dashboard/SchoolPerformance";
import { RecentPayments } from "@/components/Dashboard/RecentPayments";
import { AttendanceOverview } from "@/components/Dashboard/AttendanceOverview";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import {
  School,
  Users,
  GraduationCap,
  CreditCard,
} from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: dashboardStats, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  const overview = (dashboardStats as any)?.overview || {};

  const getMetrics = () => {
    const baseMetrics = [
      {
        title: "إجمالي الطلاب",
        value: overview.totalStudents || 0,
        icon: Users,
        trend: { value: "+5%", isPositive: true },
      },
    ];

    if (user?.role === "president") {
      return [
        {
          title: "إجمالي المدارس",
          value: overview.totalSchools || 0,
          icon: School,
          trend: { value: "+12%", isPositive: true },
        },
        ...baseMetrics,
        {
          title: "المعلمون النشطون",
          value: overview.totalTeachers || 0,
          icon: GraduationCap,
          trend: { value: "-2%", isPositive: false },
        },
        {
          title: "الإيرادات الشهرية",
          value: `${(overview.monthlyRevenue || 0).toLocaleString()} دج`,
          icon: CreditCard,
          trend: { value: "+18%", isPositive: true },
        },
      ];
    } else if (user?.role === "director") {
      return [
        ...baseMetrics,
        {
          title: "المعلمون",
          value: overview.totalTeachers || 0,
          icon: GraduationCap,
          trend: { value: "+3%", isPositive: true },
        },
        {
          title: "المجموعات",
          value: overview.totalGroups || 0,
          icon: School,
          trend: { value: "+8%", isPositive: true },
        },
      ];
    } else if (user?.role === "teacher") {
      return [
        {
          title: "المجموعات",
          value: overview.totalGroups || 0,
          icon: School,
          trend: { value: "+10%", isPositive: true },
        },
        ...baseMetrics,
      ];
    }

    return baseMetrics;
  };

  if (isLoading) {
    return (
      <MainLayout title="لوحة التحكم" description="نظرة شاملة على جميع الأنشطة">
        <div className="space-y-6" data-testid="dashboard-loading">
          {/* Loading metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-card rounded-lg border border-border p-6 shadow-sm animate-pulse">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-muted rounded-lg"></div>
                  <div className="w-12 h-6 bg-muted rounded"></div>
                </div>
                <div className="space-y-2">
                  <div className="h-8 bg-muted rounded"></div>
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                </div>
              </div>
            ))}
          </div>

          {/* Loading grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card rounded-lg border border-border p-6 shadow-sm animate-pulse">
                <div className="h-6 bg-muted rounded mb-4"></div>
                <div className="space-y-3">
                  {[...Array(3)].map((_, j) => (
                    <div key={j} className="h-4 bg-muted rounded"></div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </MainLayout>
    );
  }

  const metrics = getMetrics();

  return (
    <MainLayout title="لوحة التحكم الرئيسية" description="نظرة شاملة على جميع المدارس والأنشطة">
      <div className="space-y-6" data-testid="dashboard">
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {metrics.map((metric, index) => (
            <MetricsCard
              key={index}
              title={metric.title}
              value={metric.value}
              icon={metric.icon}
              trend={metric.trend}
            />
          ))}
        </div>

        {/* Main Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <RecentStudents />
          <QuranProgress />
          <SchoolPerformance />
        </div>

        {/* Data Tables Section */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <RecentPayments />
          <AttendanceOverview />
        </div>
      </div>
    </MainLayout>
  );
}
