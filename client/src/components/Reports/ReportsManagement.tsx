import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SchoolReports } from "./SchoolReports";
import { StudentReports } from "./StudentReports";
import { FinancialReports } from "./FinancialReports";
import { AttendanceReports } from "./AttendanceReports";
import { BarChart3, School, Users, DollarSign, Calendar } from "lucide-react";

export const ReportsManagement = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("schools");

  // Get available report tabs based on user role
  const getTabs = () => {
    const baseTabs = [
      {
        value: "schools",
        label: "تقارير المدارس",
        icon: School,
        component: <SchoolReports />
      },
      {
        value: "students", 
        label: "تقارير الطلاب",
        icon: Users,
        component: <StudentReports />
      },
      {
        value: "financial",
        label: "التقارير المالية",
        icon: DollarSign,
        component: <FinancialReports />
      },
      {
        value: "attendance",
        label: "تقارير الحضور",
        icon: Calendar,
        component: <AttendanceReports />
      }
    ];

    // Students only see their own progress report
    if (user?.role === "student") {
      return baseTabs.filter(tab => tab.value === "students");
    }

    return baseTabs;
  };

  const tabs = getTabs();

  return (
    <div className="space-y-6 rtl" dir="rtl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-right">
            <BarChart3 className="h-6 w-6" />
            نظام التقارير الشامل
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className={`grid w-full ${user?.role === "student" ? "grid-cols-1" : "grid-cols-2 md:grid-cols-4"}`} data-testid="reports-tabs">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <TabsTrigger 
                    key={tab.value}
                    value={tab.value} 
                    className="flex items-center gap-2"
                    data-testid={`tab-${tab.value}`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {tabs.map((tab) => (
              <TabsContent key={tab.value} value={tab.value} className="mt-6">
                {tab.component}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};