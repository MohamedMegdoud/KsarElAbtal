import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";

export const AttendanceOverview = () => {
  const [period, setPeriod] = useState("week");
  
  const { data: attendanceStats, isLoading } = useQuery({
    queryKey: ["/api/attendance/stats", { period }],
  });

  if (isLoading) {
    return (
      <Card className="shadow-sm" data-testid="attendance-overview-loading">
        <CardHeader>
          <CardTitle>نظرة عامة على الحضور</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 mb-6">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="text-center p-4 bg-muted rounded-lg animate-pulse">
                <div className="h-8 bg-muted-foreground rounded mb-2"></div>
                <div className="h-4 bg-muted-foreground rounded"></div>
              </div>
            ))}
          </div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center justify-between animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3"></div>
                <div className="flex items-center gap-2">
                  <div className="w-20 bg-muted rounded-full h-2"></div>
                  <div className="h-4 bg-muted rounded w-8"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calculate overall statistics
  const stats = attendanceStats?.stats || [];
  const totalRecords = stats.reduce((sum: number, stat: any) => sum + stat.count, 0);
  const presentCount = stats.find((s: any) => s._id === "present")?.count || 0;
  const lateCount = stats.find((s: any) => s._id === "late")?.count || 0;
  const attendanceRate = totalRecords > 0 ? Math.round(((presentCount + lateCount) / totalRecords) * 100) : 0;

  // Mock school attendance data for display
  const schoolAttendance = [
    { name: "مدرسة النور", rate: 94 },
    { name: "مدرسة الفجر", rate: 91 },
    { name: "مدرسة الهدى", rate: 87 },
  ];

  return (
    <Card className="shadow-sm" data-testid="attendance-overview">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>نظرة عامة على الحضور</CardTitle>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-32" data-testid="period-selector">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">هذا الأسبوع</SelectItem>
              <SelectItem value="month">هذا الشهر</SelectItem>
              <SelectItem value="lastMonth">الشهر الماضي</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="text-center p-4 bg-muted rounded-lg">
            <div className="text-2xl font-bold text-primary" data-testid="attendance-rate">
              {attendanceRate}%
            </div>
            <div className="text-sm text-muted-foreground">معدل الحضور</div>
          </div>
          <div className="text-center p-4 bg-muted rounded-lg">
            <div className="text-2xl font-bold text-secondary" data-testid="present-today">
              {presentCount + lateCount}
            </div>
            <div className="text-sm text-muted-foreground">طالب حاضر</div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-medium text-sm">الحضور حسب المدرسة</h4>
          {schoolAttendance.map((school, index) => (
            <div 
              key={school.name}
              className="flex items-center justify-between"
              data-testid={`school-attendance-${index}`}
            >
              <span className="text-sm" data-testid="school-name">{school.name}</span>
              <div className="flex items-center gap-2">
                <div className="w-20 bg-muted rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ width: `${school.rate}%` }}
                    data-testid="school-attendance-bar"
                  ></div>
                </div>
                <span className="text-sm font-medium" data-testid="school-attendance-rate">
                  {school.rate}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
