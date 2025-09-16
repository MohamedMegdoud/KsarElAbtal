import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProgressStats } from "./ProgressStats";
import { ProgressRecord } from "./ProgressRecord";
import { ProgressHistory } from "./ProgressHistory";
import { BookOpen, BarChart3, History, Plus } from "lucide-react";

export const ProgressManagement = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  // Different views based on user role
  const getTabs = () => {
    const baseTabs = [
      {
        value: "overview",
        label: "نظرة عامة",
        icon: BarChart3,
        component: <ProgressStats />
      },
      {
        value: "history", 
        label: "سجل التقدم",
        icon: History,
        component: <ProgressHistory />
      }
    ];

    // Teachers can record progress
    if (user?.role === "teacher") {
      baseTabs.unshift({
        value: "record",
        label: "تسجيل التقدم",
        icon: Plus,
        component: <ProgressRecord />
      });
    }

    return baseTabs;
  };

  const tabs = getTabs();

  return (
    <div className="space-y-6 rtl" dir="rtl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-right">
            <BookOpen className="h-6 w-6" />
            تتبع التقدم القرآني
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 md:grid-cols-3" data-testid="progress-tabs">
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