import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { User, BookOpen, Calendar, Download, Star, CheckCircle } from "lucide-react";

interface StudentReport {
  student: {
    id: string;
    name: string;
    studentId: string;
    school: string;
    group: string;
    phone: string;
    status: string;
  };
  progress: {
    totalSurahs: number;
    completedSurahs: number;
    memorizedSurahs: number;
    reviewedSurahs: number;
    totalVerses: number;
    surahDetails: Array<{
      surahName: string;
      surahNumber: number;
      completed: number;
      reviewed: number;
      memorized: number;
      totalVerses: number;
      latestActivity: string;
    }>;
    recentActivities: Array<{
      date: string;
      activity: string;
      surah: string;
      verses: number;
      notes?: string;
    }>;
  };
  attendance: {
    totalSessions: number;
    presentSessions: number;
    absentSessions: number;
    attendanceRate: number;
  };
}

interface StudentReportsResponse {
  reports: StudentReport[];
}

const activityLabels = {
  completed: "اكتمال",
  memorized: "حفظ",
  reviewed: "مراجعة",
  studied: "دراسة"
};

export const StudentReports = () => {
  const { user } = useAuth();
  const [selectedStudent, setSelectedStudent] = useState<string>("all");
  const [selectedSchool, setSelectedSchool] = useState<string>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: reportsData, isLoading } = useQuery<StudentReportsResponse>({
    queryKey: ["/api/reports/students", selectedStudent, selectedSchool, startDate, endDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedStudent !== "all") params.append("studentId", selectedStudent);
      if (selectedSchool !== "all") params.append("schoolId", selectedSchool);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      
      const token = localStorage.getItem("auth_token");
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      
      const response = await fetch(`/api/reports/students?${params.toString()}`, {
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
      "اسم الطالب",
      "رقم الطالب", 
      "المدرسة",
      "الفصل",
      "رقم الهاتف",
      "الحالة",
      "إجمالي السور",
      "السور المكتملة",
      "السور المحفوظة",
      "السور المراجعة",
      "إجمالي الآيات",
      "إجمالي الجلسات",
      "جلسات الحضور",
      "جلسات الغياب",
      "معدل الحضور %"
    ];

    const csvRows = [headers.join(',')];

    reportsData.reports.forEach(report => {
      const row = [
        `"${report.student.name}"`,
        `"${report.student.studentId}"`,
        `"${report.student.school}"`,
        `"${report.student.group || ''}"`,
        `"${report.student.phone || ''}"`,
        `"${report.student.status === 'active' ? 'نشط' : 'غير نشط'}"`,
        report.progress.totalSurahs,
        report.progress.completedSurahs,
        report.progress.memorizedSurahs,
        report.progress.reviewedSurahs,
        report.progress.totalVerses,
        report.attendance.totalSessions,
        report.attendance.presentSessions,
        report.attendance.absentSessions,
        report.attendance.attendanceRate.toFixed(1)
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
    link.setAttribute('download', `student_reports_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-6 bg-gray-200 rounded w-1/3"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 rtl" dir="rtl">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-4">
          {user?.role !== "student" && (
            <>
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
          data-testid="export-student-reports"
        >
          <Download className="h-4 w-4 mr-2" />
          تصدير التقرير
        </Button>
      </div>

      {/* Student Reports */}
      <div className="space-y-6">
        {reportsData?.reports && reportsData.reports.length > 0 ? (
          reportsData.reports.map((report, index) => (
            <Card key={report.student.id} data-testid={`student-report-${index}`}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <User className="h-6 w-6 text-blue-500" />
                    <div>
                      <CardTitle className="text-right">{report.student.name}</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        رقم الطالب: {report.student.studentId} • {report.student.school}
                      </p>
                      {report.student.group && (
                        <p className="text-xs text-muted-foreground">
                          الفصل: {report.student.group}
                        </p>
                      )}
                    </div>
                  </div>
                  <Badge variant={report.student.status === "active" ? "default" : "secondary"}>
                    {report.student.status === "active" ? "نشط" : "غير نشط"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Progress Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="p-4 text-center">
                      <BookOpen className="h-8 w-8 mx-auto text-green-500 mb-2" />
                      <div className="text-2xl font-bold">{report.progress.completedSurahs}</div>
                      <div className="text-sm text-muted-foreground">سورة مكتملة</div>
                      <div className="text-xs text-muted-foreground">
                        من أصل {report.progress.totalSurahs} سورة
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 text-center">
                      <Star className="h-8 w-8 mx-auto text-yellow-500 mb-2" />
                      <div className="text-2xl font-bold">{report.progress.memorizedSurahs}</div>
                      <div className="text-sm text-muted-foreground">سورة محفوظة</div>
                      <div className="text-xs text-muted-foreground">
                        {report.progress.totalVerses} آية إجمالية
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 text-center">
                      <Calendar className="h-8 w-8 mx-auto text-purple-500 mb-2" />
                      <div className="text-2xl font-bold">{report.attendance.attendanceRate.toFixed(1)}%</div>
                      <div className="text-sm text-muted-foreground">معدل الحضور</div>
                      <div className="text-xs text-muted-foreground">
                        {report.attendance.presentSessions} من {report.attendance.totalSessions} جلسة
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Progress Details */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Surah Progress */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-right text-lg">تفاصيل التقدم القرآني</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {report.progress.surahDetails.length > 0 ? (
                        <div className="space-y-3 max-h-80 overflow-y-auto">
                          {report.progress.surahDetails.map((surah, i) => (
                            <div key={i} className="border rounded-lg p-3">
                              <div className="flex items-center justify-between mb-2">
                                <div>
                                  <div className="font-medium">{surah.surahName}</div>
                                  <div className="text-sm text-muted-foreground">
                                    السورة رقم {surah.surahNumber}
                                  </div>
                                </div>
                                <div className="flex gap-1">
                                  {surah.completed > 0 && (
                                    <Badge variant="default" className="text-xs">
                                      مكتملة
                                    </Badge>
                                  )}
                                  {surah.memorized > 0 && (
                                    <Badge variant="secondary" className="text-xs">
                                      محفوظة
                                    </Badge>
                                  )}
                                  {surah.reviewed > 0 && (
                                    <Badge variant="outline" className="text-xs">
                                      مراجعة
                                    </Badge>
                                  )}
                                </div>
                              </div>
                              <div className="text-xs text-muted-foreground">
                                آخر نشاط: {new Date(surah.latestActivity).toLocaleDateString('ar-DZ')}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                إجمالي الآيات: {surah.totalVerses}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-center text-muted-foreground py-8">
                          لا يوجد تقدم قرآني مسجل
                        </p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Recent Activities */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-right text-lg">الأنشطة الأخيرة</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {report.progress.recentActivities.length > 0 ? (
                        <div className="space-y-3 max-h-80 overflow-y-auto">
                          {report.progress.recentActivities.map((activity, i) => (
                            <div key={i} className="border-l-4 border-blue-500 pl-3 py-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <CheckCircle className="h-4 w-4 text-green-500" />
                                  <span className="font-medium">
                                    {activityLabels[activity.activity as keyof typeof activityLabels] || activity.activity}
                                  </span>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  {new Date(activity.date).toLocaleDateString('ar-DZ')}
                                </span>
                              </div>
                              <div className="text-sm text-muted-foreground mt-1">
                                {activity.surah} • {activity.verses} آية
                              </div>
                              {activity.notes && (
                                <div className="text-xs text-muted-foreground mt-1 italic">
                                  {activity.notes}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-center text-muted-foreground py-8">
                          لا توجد أنشطة أخيرة
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Attendance Progress */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-right text-lg">إحصائيات الحضور</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>معدل الحضور</span>
                          <span className="font-medium">{report.attendance.attendanceRate.toFixed(1)}%</span>
                        </div>
                        <Progress value={report.attendance.attendanceRate} className="h-2" />
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div>
                          <div className="text-2xl font-bold text-green-600">
                            {report.attendance.presentSessions}
                          </div>
                          <div className="text-sm text-muted-foreground">جلسات حضور</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-red-600">
                            {report.attendance.absentSessions}
                          </div>
                          <div className="text-sm text-muted-foreground">جلسات غياب</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-blue-600">
                            {report.attendance.totalSessions}
                          </div>
                          <div className="text-sm text-muted-foreground">إجمالي الجلسات</div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="p-6 text-center">
              <User className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">لا توجد تقارير طلاب</h3>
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