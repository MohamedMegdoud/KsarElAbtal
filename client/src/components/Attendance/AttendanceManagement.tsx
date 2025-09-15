import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AttendanceStats } from "./AttendanceStats";
import { AttendanceRecord } from "./AttendanceRecord";
import { AttendanceHistory } from "./AttendanceHistory";
import { Calendar, ClipboardCheck, BarChart3 } from "lucide-react";

export const AttendanceManagement = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  // Different views based on user role
  const getTabs = () => {
    const baseTabs = [
      {
        value: "overview",
        label: "نظرة عامة",
        icon: BarChart3,
        component: <AttendanceStats />
      },
      {
        value: "history", 
        label: "سجل الحضور",
        icon: Calendar,
        component: <AttendanceHistory />
      }
    ];

    // Teachers can record attendance
    if (user?.role === "teacher") {
      baseTabs.unshift({
        value: "record",
        label: "تسجيل الحضور",
        icon: ClipboardCheck,
        component: <AttendanceRecord />
      });
    }

    return baseTabs;
  };

  const tabs = getTabs();

  return (
    <div className="space-y-6" data-testid="attendance-management">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">إدارة الحضور</h1>
          <p className="text-muted-foreground">
            {user?.role === "teacher" 
              ? "تسجيل ومتابعة حضور الطلاب في مجموعاتك"
              : "مراقبة وتحليل حضور الطلاب"
            }
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-3">
          {tabs.map((tab) => (
            <TabsTrigger 
              key={tab.value} 
              value={tab.value}
              className="flex items-center gap-2"
              data-testid={`tab-${tab.value}`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="space-y-6">
            {tab.component}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};