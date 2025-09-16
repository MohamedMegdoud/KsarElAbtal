import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, Users, TrendingUp, Download, CheckCircle, XCircle, Clock } from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

interface AttendanceReportData {
  summary: {
    totalStudents: number;
    totalSessions: number;
    overallAttendanceRate: number;
    averageSessionsPerStudent: number;
  };
  dailyAttendance: Array<{
    date: string;
    present: number;
    absent: number;
    late: number;
    total: number;
    attendanceRate: number;
  }>;
  studentReports: Array<{
    student: {
      id: string;
      name: string;
      studentId: string;
      school: string;
      group: string;
    };
    attendance: {
      totalSessions: number;
      presentSessions: number;
      absentSessions: number;
      lateSessions: number;
      attendanceRate: number;
    };
  }>;
}

export const AttendanceReports = () => {
  const { user } = useAuth();
  const [selectedStudent, setSelectedStudent] = useState<string>("all");
  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [selectedSchool, setSelectedSchool] = useState<string>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: attendanceData, isLoading } = useQuery<AttendanceReportData>({
    queryKey: ["/api/reports/attendance", selectedStudent, selectedGroup, selectedSchool, startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedStudent !== "all") params.append("studentId", selectedStudent);
      if (selectedGroup !== "all") params.append("groupId", selectedGroup);
      if (selectedSchool !== "all") params.append("schoolId", selectedSchool);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      
      const token = localStorage.getItem("auth_token");
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      
      const response = await fetch(`/api/reports/attendance?${params.toString()}`, {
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

  const { data: students } = useQuery<Array<{id: string, firstName: string, lastName: string, studentId: string}>>({
    queryKey: ["/api/students"],
    enabled: user?.role !== "student",
  });

  const { data: groups } = useQuery<Array<{id: string, name: string}>>({
    queryKey: ["/api/groups"],
    enabled: user?.role !== "student",
  });

  const { data: schools } = useQuery<Array<{id: string, name: string}>>({
    queryKey: ["/api/schools"],
    enabled: user?.role === "president",
  });

  const handleExport = () => {
    if (!attendanceData) {
      console.log("No data to export");
      return;
    }

    // Generate CSV content with Arabic-friendly encoding
    const csvSections = [];

    // Summary section
    csvSections.push("ملخص تقارير الحضور");
    csvSections.push("البيان,القيمة");
    csvSections.push(`"إجمالي الطلاب",${attendanceData.summary?.totalStudents || 0}`);
    csvSections.push(`"إجمالي الجلسات",${attendanceData.summary?.totalSessions || 0}`);
    csvSections.push(`"معدل الحضور العام %",${attendanceData.summary?.overallAttendanceRate?.toFixed(1) || 0}`);
    csvSections.push(`"متوسط الجلسات لكل طالب",${attendanceData.summary?.averageSessionsPerStudent || 0}`);
    csvSections.push("");

    // Daily attendance section
    if (attendanceData.dailyAttendance && attendanceData.dailyAttendance.length > 0) {
      csvSections.push("الحضور اليومي");
      csvSections.push("التاريخ,الحاضرين,الغائبين,المتأخرين,إجمالي,معدل الحضور %");
      attendanceData.dailyAttendance.slice(-30).forEach(day => {
        csvSections.push([
          `"${day.date}"`,
          day.present,
          day.absent,
          day.late,
          day.total,
          day.attendanceRate.toFixed(1)
        ].join(','));
      });
      csvSections.push("");
    }

    // Student reports section
    if (attendanceData.studentReports && attendanceData.studentReports.length > 0) {
      csvSections.push("تقرير حضور الطلاب");
      csvSections.push("اسم الطالب,رقم الطالب,المدرسة,الفصل,إجمالي الجلسات,جلسات الحضور,جلسات الغياب,جلسات التأخير,معدل الحضور %");
      attendanceData.studentReports.forEach(report => {
        csvSections.push([
          `"${report.student.name}"`,
          `"${report.student.studentId}"`,
          `"${report.student.school}"`,
          `"${report.student.group || ''}"`,
          report.attendance.totalSessions,
          report.attendance.presentSessions,
          report.attendance.absentSessions,
          report.attendance.lateSessions,
          report.attendance.attendanceRate.toFixed(1)
        ].join(','));
      });
    }

    // Add UTF-8 BOM for Excel compatibility with Arabic
    const csvContent = '\uFEFF' + csvSections.join('\n');
    
    // Create and download CSV file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `attendance_reports_${new Date().toISOString().split('T')[0]}.csv`);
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

          {user?.role !== "student" && (
            <>
              <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                <SelectTrigger className="w-48" data-testid="filter-group">
                  <SelectValue placeholder="اختر الفصل" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الفصول</SelectItem>
                  {Array.isArray(groups) && groups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                <SelectTrigger className="w-60" data-testid="filter-student">
                  <SelectValue placeholder="اختر الطالب" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الطلاب</SelectItem>
                  {Array.isArray(students) && students.map((student) => (
                    <SelectItem key={student.id} value={student.id}>
                      {student.firstName} {student.lastName} ({student.studentId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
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
          data-testid="export-attendance-reports"
        >
          <Download className="h-4 w-4 mr-2" />
          تصدير التقرير
        </Button>
      </div>

      {/* Summary Cards */}
      {attendanceData?.summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card data-testid="total-students">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">إجمالي الطلاب</p>
                  <p className="text-2xl font-bold">{attendanceData.summary.totalStudents}</p>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card data-testid="total-sessions">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">إجمالي الجلسات</p>
                  <p className="text-2xl font-bold">{attendanceData.summary.totalSessions}</p>
                </div>
                <Calendar className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card data-testid="overall-attendance">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">معدل الحضور العام</p>
                  <p className="text-2xl font-bold">{attendanceData.summary.overallAttendanceRate.toFixed(1)}%</p>
                </div>
                <TrendingUp className="h-8 w-8 text-orange-500" />
              </div>
              <div className="mt-2">
                <Progress value={attendanceData.summary.overallAttendanceRate} className="h-2" />
              </div>
            </CardContent>
          </Card>

          <Card data-testid="avg-sessions">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">متوسط الجلسات لكل طالب</p>
                  <p className="text-2xl font-bold">{attendanceData.summary.averageSessionsPerStudent}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Daily Attendance Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-right">الحضور اليومي</CardTitle>
        </CardHeader>
        <CardContent>
          {attendanceData?.dailyAttendance && attendanceData.dailyAttendance.length > 0 ? (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {attendanceData.dailyAttendance.slice(-14).map((day, index) => (
                <div key={index} className="border rounded-lg p-4" data-testid={`daily-attendance-${index}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">
                      {format(new Date(day.date), "EEEE، dd MMMM yyyy", { locale: ar })}
                    </span>
                    <Badge 
                      variant={day.attendanceRate >= 80 ? "default" : day.attendanceRate >= 60 ? "secondary" : "destructive"}
                    >
                      {day.attendanceRate.toFixed(1)}%
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-4 text-center text-sm mb-2">
                    <div>
                      <div className="flex items-center justify-center gap-1">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="font-medium text-green-600">{day.present}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">حاضر</div>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1">
                        <XCircle className="h-4 w-4 text-red-500" />
                        <span className="font-medium text-red-600">{day.absent}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">غائب</div>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1">
                        <Clock className="h-4 w-4 text-yellow-500" />
                        <span className="font-medium text-yellow-600">{day.late}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">متأخر</div>
                    </div>
                    <div>
                      <div className="font-medium text-blue-600">{day.total}</div>
                      <div className="text-xs text-muted-foreground">إجمالي</div>
                    </div>
                  </div>
                  
                  <Progress value={day.attendanceRate} className="h-2" />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              لا توجد بيانات حضور للفترة المحددة
            </p>
          )}
        </CardContent>
      </Card>

      {/* Student Attendance Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-right">تقرير حضور الطلاب</CardTitle>
        </CardHeader>
        <CardContent>
          {attendanceData?.studentReports && attendanceData.studentReports.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">الطالب</TableHead>
                  <TableHead className="text-right">المدرسة/الفصل</TableHead>
                  <TableHead className="text-right">إجمالي الجلسات</TableHead>
                  <TableHead className="text-right">حاضر</TableHead>
                  <TableHead className="text-right">غائب</TableHead>
                  <TableHead className="text-right">متأخر</TableHead>
                  <TableHead className="text-right">معدل الحضور</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendanceData.studentReports.map((report, index) => (
                  <TableRow key={report.student.id} data-testid={`student-attendance-${index}`}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{report.student.name}</div>
                        <div className="text-sm text-muted-foreground">{report.student.studentId}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="text-sm">{report.student.school}</div>
                        <div className="text-xs text-muted-foreground">{report.student.group || "لا يوجد فصل"}</div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center font-medium">
                      {report.attendance.totalSessions}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-green-600 font-medium">
                          {report.attendance.presentSessions}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <XCircle className="h-4 w-4 text-red-500" />
                        <span className="text-red-600 font-medium">
                          {report.attendance.absentSessions}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Clock className="h-4 w-4 text-yellow-500" />
                        <span className="text-yellow-600 font-medium">
                          {report.attendance.lateSessions}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-1">
                        <Badge 
                          variant={
                            report.attendance.attendanceRate >= 80 ? "default" : 
                            report.attendance.attendanceRate >= 60 ? "secondary" : "destructive"
                          }
                        >
                          {report.attendance.attendanceRate.toFixed(1)}%
                        </Badge>
                        <Progress 
                          value={report.attendance.attendanceRate} 
                          className="h-1 w-16" 
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              لا توجد تقارير حضور للمعايير المحددة
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};