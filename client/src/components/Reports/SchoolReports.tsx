import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { School, Users, DollarSign, Calendar, Download, TrendingUp, BookOpen } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface SchoolReport {
  school: {
    id: string;
    name: string;
    address: string;
  };
  students: {
    total: number;
    active: number;
    inactive: number;
  };
  teachers: {
    total: number;
  };
  groups: {
    total: number;
  };
  attendance: {
    totalSessions: number;
    averageAttendanceRate: number;
    presentToday: number;
    absentToday: number;
  };
  payments: {
    totalRevenue: number;
    monthlyRevenue: number;
    paidStudents: number;
    pendingStudents: number;
    overdueStudents: number;
  };
  progress: {
    totalLogs: number;
    averageSurahsCompleted: number;
    topPerformers: Array<{
      studentName: string;
      completedSurahs: number;
    }>;
  };
}

interface SchoolReportsResponse {
  reports: SchoolReport[];
  summary: {
    totalSchools: number;
    totalStudents: number;
    totalTeachers: number;
    totalRevenue: number;
    overallAttendanceRate: number;
  };
}

export const SchoolReports = () => {
  const { user } = useAuth();
  const [selectedSchool, setSelectedSchool] = useState<string>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: reportsData, isLoading } = useQuery<SchoolReportsResponse>({
    queryKey: ["/api/reports/schools", selectedSchool, startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedSchool !== "all") params.append("schoolId", selectedSchool);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      
      const token = localStorage.getItem("auth_token");
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      
      const response = await fetch(`/api/reports/schools?${params.toString()}`, {
        headers,
        credentials: "include",
      });
      
      if (!response.ok) {
        const text = (await response.text()) || response.statusText;
        throw new Error(`${response.status}: ${text}`);
      }
      
      return response.json();
    },
  });

  const { data: schools } = useQuery<Array<{id: string, name: string}>>({
    queryKey: ["/api/schools"],
    enabled: user?.role === "president",
  });

  const handleExport = () => {
    if (!reportsData || !reportsData.reports || reportsData.reports.length === 0) {
      console.log("No data to export");
      return;
    }

    // Generate CSV content with Arabic-friendly encoding
    const headers = [
      "اسم المدرسة",
      "العنوان", 
      "إجمالي الطلاب",
      "الطلاب النشطين",
      "الطلاب غير النشطين",
      "عدد المعلمين",
      "عدد الفصول",
      "معدل الحضور %",
      "الحاضرين اليوم",
      "الغائبين اليوم",
      "إجمالي الإيرادات",
      "إيرادات الشهر",
      "الطلاب المدفوعين",
      "الطلاب المعلقين",
      "الطلاب المتأخرين",
      "سجلات التقدم",
      "متوسط السور المكتملة"
    ];

    const csvRows = [headers.join(',')];

    reportsData.reports.forEach(report => {
      const row = [
        `"${report.school.name}"`,
        `"${report.school.address}"`,
        report.students.total,
        report.students.active,
        report.students.inactive,
        report.teachers.total,
        report.groups.total,
        report.attendance.averageAttendanceRate.toFixed(1),
        report.attendance.presentToday,
        report.attendance.absentToday,
        report.payments.totalRevenue,
        report.payments.monthlyRevenue,
        report.payments.paidStudents,
        report.payments.pendingStudents,
        report.payments.overdueStudents,
        report.progress.totalLogs,
        report.progress.averageSurahsCompleted.toFixed(1)
      ];
      csvRows.push(row.join(','));
    });

    // Add UTF-8 BOM for Excel compatibility with Arabic
    const csvContent = '\uFEFF' + csvRows.join('\n');
    
    // Create and download CSV file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `school_reports_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-8 bg-gray-200 rounded w-3/4"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 rtl" dir="rtl">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-4">
          {user?.role === "president" && (
            <Select value={selectedSchool} onValueChange={setSelectedSchool}>
              <SelectTrigger className="w-48" data-testid="filter-school">
                <SelectValue placeholder="اختر المدرسة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع المدارس</SelectItem>
                {Array.isArray(schools) && schools.map((school) => (
                  <SelectItem key={school.id} value={school.id}>
                    {school.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          
          <div className="flex gap-2">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="من تاريخ"
              className="w-40"
              data-testid="start-date"
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              placeholder="إلى تاريخ"
              className="w-40"
              data-testid="end-date"
            />
          </div>
        </div>

        <Button 
          onClick={handleExport} 
          variant="outline" 
          size="sm"
          data-testid="export-reports"
        >
          <Download className="h-4 w-4 mr-2" />
          تصدير التقرير
        </Button>
      </div>

      {/* Summary Cards */}
      {reportsData?.summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card data-testid="summary-schools">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">إجمالي المدارس</p>
                  <p className="text-2xl font-bold">{reportsData.summary.totalSchools}</p>
                </div>
                <School className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card data-testid="summary-students">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">إجمالي الطلاب</p>
                  <p className="text-2xl font-bold">{reportsData.summary.totalStudents}</p>
                </div>
                <Users className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card data-testid="summary-revenue">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">إجمالي الإيرادات</p>
                  <p className="text-2xl font-bold">{reportsData.summary.totalRevenue.toLocaleString()} دج</p>
                </div>
                <DollarSign className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>

          <Card data-testid="summary-attendance">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">معدل الحضور العام</p>
                  <p className="text-2xl font-bold">{reportsData.summary.overallAttendanceRate.toFixed(1)}%</p>
                </div>
                <Calendar className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* School Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {reportsData?.reports && reportsData.reports.length > 0 ? (
          reportsData.reports.map((report, index) => (
            <Card key={report.school.id} data-testid={`school-report-${index}`}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-right">
                  <School className="h-5 w-5" />
                  {report.school.name}
                </CardTitle>
                <p className="text-sm text-muted-foreground">{report.school.address}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Students Info */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">الطلاب</span>
                    <span className="text-sm">{report.students.total} طالب</span>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="default">{report.students.active} نشط</Badge>
                    <Badge variant="secondary">{report.students.inactive} غير نشط</Badge>
                    <Badge variant="outline">{report.teachers.total} معلم</Badge>
                  </div>
                </div>

                {/* Attendance */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">معدل الحضور</span>
                    <span className="text-sm">{report.attendance.averageAttendanceRate.toFixed(1)}%</span>
                  </div>
                  <Progress value={report.attendance.averageAttendanceRate} className="h-2" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>حاضر اليوم: {report.attendance.presentToday}</span>
                    <span>غائب اليوم: {report.attendance.absentToday}</span>
                  </div>
                </div>

                {/* Financial */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">الإيرادات</span>
                    <span className="text-sm">{report.payments.totalRevenue.toLocaleString()} دج</span>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="default">{report.payments.paidStudents} مدفوع</Badge>
                    <Badge variant="secondary">{report.payments.pendingStudents} معلق</Badge>
                    <Badge variant="destructive">{report.payments.overdueStudents} متأخر</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    الشهر الحالي: {report.payments.monthlyRevenue.toLocaleString()} دج
                  </div>
                </div>

                {/* Progress */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">التقدم القرآني</span>
                    <span className="text-sm">{report.progress.totalLogs} سجل</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    متوسط السور المكتملة: {report.progress.averageSurahsCompleted.toFixed(1)}
                  </div>
                  
                  {/* Top Performers */}
                  {report.progress.topPerformers.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-xs font-medium">أفضل الطلاب:</span>
                      {report.progress.topPerformers.slice(0, 3).map((performer, i) => (
                        <div key={i} className="flex justify-between text-xs">
                          <span>{performer.studentName}</span>
                          <span>{performer.completedSurahs} سورة</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card className="col-span-full">
            <CardContent className="p-6 text-center">
              <School className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">لا توجد تقارير</h3>
              <p className="mt-1 text-sm text-gray-500">
                لم يتم العثور على تقارير للمعايير المحددة.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};