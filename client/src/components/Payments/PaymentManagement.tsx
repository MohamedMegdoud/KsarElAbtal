import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PaymentStats } from "./PaymentStats";
import { PaymentForm } from "./PaymentForm";
import { PaymentHistory } from "./PaymentHistory";
import { CreditCard, BarChart3, History, Plus } from "lucide-react";

export const PaymentManagement = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  // Different views based on user role
  const getTabs = () => {
    const baseTabs = [
      {
        value: "overview",
        label: "نظرة عامة",
        icon: BarChart3,
        component: <PaymentStats />
      },
      {
        value: "history", 
        label: "سجل المدفوعات",
        icon: History,
        component: <PaymentHistory />
      }
    ];

    // Presidents, Directors, and Teachers can add payments
    if (user?.role === "president" || user?.role === "director" || user?.role === "teacher") {
      baseTabs.unshift({
        value: "add",
        label: "إضافة دفعة",
        icon: Plus,
        component: <PaymentForm />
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
            <CreditCard className="h-6 w-6" />
            إدارة المدفوعات والاشتراكات
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 md:grid-cols-3" data-testid="payment-tabs">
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