import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Users, 
  UserCheck, 
  UserX, 
  Clock, 
  Shield,
  Calendar as CalendarIcon,
  Download
} from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

interface StatsData {
  totalRecords: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  attendanceRate: number;
}

interface SchoolsResponse {
  schools: any[];
}

export const AttendanceStats = () => {
  const { user } = useAuth();
  const [dateFilter, setDateFilter] = useState<{ start?: Date; end?: Date }>({});
  const [schoolFilter, setSchoolFilter] = useState("all");

  // Get attendance statistics
  const { data: attendanceStats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/attendance/stats", { 
      startDate: dateFilter.start?.toISOString().split('T')[0],
      endDate: dateFilter.end?.toISOString().split('T')[0],
      schoolId: schoolFilter !== "all" ? schoolFilter : undefined
    }],
  });

  // Get schools list for presidents
  const { data: schoolsData } = useQuery({
    queryKey: ["/api/schools"],
    enabled: user?.role === "president",
  });

  const schoolsResponse = schoolsData as SchoolsResponse | undefined;
  const schools = schoolsResponse?.schools || (Array.isArray(schoolsData) ? schoolsData : []);

  const stats: StatsData = (attendanceStats as StatsData) || {
    totalRecords: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    excusedCount: 0,
    attendanceRate: 0
  };

  const getStatusCards = () => [
    {
      title: "إجمالي السجلات",
      value: stats.totalRecords,
      icon: Users,
      color: "bg-blue-500",
      textColor: "text-blue-600"
    },
    {
      title: "حاضر",
      value: stats.presentCount,
      icon: UserCheck,
      color: "bg-green-500", 
      textColor: "text-green-600"
    },
    {
      title: "غائب",
      value: stats.absentCount,
      icon: UserX,
      color: "bg-red-500",
      textColor: "text-red-600"
    },
    {
      title: "متأخر",
      value: stats.lateCount,
      icon: Clock,
      color: "bg-yellow-500",
      textColor: "text-yellow-600"
    },
    {
      title: "معذور",
      value: stats.excusedCount,
      icon: Shield,
      color: "bg-purple-500",
      textColor: "text-purple-600"
    }
  ];

  if (statsLoading) {
    return (
      <div className="space-y-6" data-testid="attendance-stats-loading">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-16 bg-muted rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="attendance-stats">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            فلترة الإحصائيات
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            {/* Date Range Picker */}
            <div className="flex gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="justify-start text-left font-normal"
                    data-testid="date-start-picker"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateFilter.start ? format(dateFilter.start, "PPP", { locale: ar }) : "تاريخ البداية"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateFilter.start}
                    onSelect={(date) => setDateFilter(prev => ({ ...prev, start: date }))}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>

              <Popover>
                <PopoverTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="justify-start text-left font-normal"
                    data-testid="date-end-picker"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateFilter.end ? format(dateFilter.end, "PPP", { locale: ar }) : "تاريخ النهاية"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateFilter.end}
                    onSelect={(date) => setDateFilter(prev => ({ ...prev, end: date }))}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>

              <Button 
                variant="outline" 
                onClick={() => setDateFilter({})}
                data-testid="clear-dates"
              >
                مسح التواريخ
              </Button>
            </div>

            {/* School Filter for Presidents */}
            {user?.role === "president" && schools.length > 0 && (
              <Select value={schoolFilter} onValueChange={setSchoolFilter}>
                <SelectTrigger className="w-48" data-testid="select-school-filter">
                  <SelectValue placeholder="جميع المدارس" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المدارس</SelectItem>
                  {schools.map((school: any) => (
                    <SelectItem key={school.id || school._id} value={school.id || school._id}>
                      {school.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Button variant="outline" className="gap-2" data-testid="export-stats">
              <Download className="h-4 w-4" />
              تصدير التقرير
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {getStatusCards().map((card, index) => (
          <Card key={index} className="relative overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">{card.title}</p>
                  <p className={`text-2xl font-bold ${card.textColor}`}>{card.value}</p>
                </div>
                <div className={`p-3 rounded-full ${card.color} bg-opacity-10`}>
                  <card.icon className={`h-6 w-6 ${card.textColor}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Attendance Rate */}
      <Card>
        <CardHeader>
          <CardTitle>معدل الحضور</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">معدل الحضور الإجمالي</span>
              <Badge variant={stats.attendanceRate >= 85 ? "default" : stats.attendanceRate >= 70 ? "secondary" : "destructive"}>
                {stats.attendanceRate}%
              </Badge>
            </div>
            <Progress value={stats.attendanceRate} className="w-full" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="text-center">
                <div className="text-green-600 font-semibold">{stats.presentCount}</div>
                <div className="text-muted-foreground">حاضر</div>
              </div>
              <div className="text-center">
                <div className="text-yellow-600 font-semibold">{stats.lateCount}</div>
                <div className="text-muted-foreground">متأخر</div>
              </div>
              <div className="text-center">
                <div className="text-red-600 font-semibold">{stats.absentCount}</div>
                <div className="text-muted-foreground">غائب</div>
              </div>
              <div className="text-center">
                <div className="text-purple-600 font-semibold">{stats.excusedCount}</div>
                <div className="text-muted-foreground">معذور</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};