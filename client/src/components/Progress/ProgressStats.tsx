import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, TrendingUp, Users, Award, Download } from "lucide-react";

interface ProgressStatsData {
  totalStudents: number;
  activeStudents: number;
  totalSurahs: number;
  completedSurahs: number;
  averageProgress: number;
  monthlyProgress: number;
  topPerformers: Array<{
    id: string;
    name: string;
    completedSurahs: number;
    currentSurah: string;
  }>;
  surahStats: Array<{
    surahName: string;
    completedStudents: number;
    inProgressStudents: number;
  }>;
}

export const ProgressStats = () => {
  const { user } = useAuth();
  const [selectedSchool, setSelectedSchool] = useState<string>("all");
  const [dateRange, setDateRange] = useState<string>("this-month");

  const { data: stats, isLoading } = useQuery<ProgressStatsData>({
    queryKey: ["/api/progress/stats", selectedSchool === "all" ? "" : selectedSchool, dateRange],
  });

  const { data: schools } = useQuery<Array<{id: string, name: string}>>({
    queryKey: ["/api/schools"],
    enabled: user?.role === "president",
  });

  const handleExport = () => {
    // Export functionality to be implemented
    console.log("Exporting progress stats...");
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
                {schools?.map((school) => (
                  <SelectItem key={school.id} value={school.id}>
                    {school.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-40" data-testid="filter-date">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="this-week">هذا الأسبوع</SelectItem>
              <SelectItem value="this-month">هذا الشهر</SelectItem>
              <SelectItem value="this-quarter">هذا الفصل</SelectItem>
              <SelectItem value="this-year">هذا العام</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button 
          onClick={handleExport} 
          variant="outline" 
          size="sm"
          data-testid="export-progress"
        >
          <Download className="h-4 w-4 mr-2" />
          تصدير التقرير
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card data-testid="card-total-students">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">إجمالي الطلاب</p>
                <p className="text-2xl font-bold">{stats?.totalStudents || 0}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
            <div className="mt-2">
              <Badge variant="secondary">{stats?.activeStudents || 0} نشط</Badge>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-completed-surahs">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">السور المكتملة</p>
                <p className="text-2xl font-bold">{stats?.completedSurahs || 0}</p>
              </div>
              <BookOpen className="h-8 w-8 text-green-500" />
            </div>
            <div className="mt-2">
              <span className="text-sm text-muted-foreground">
                من أصل {stats?.totalSurahs || 114} سورة
              </span>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-average-progress">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">متوسط التقدم</p>
                <p className="text-2xl font-bold">{stats?.averageProgress || 0}%</p>
              </div>
              <TrendingUp className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-monthly-progress">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">التقدم الشهري</p>
                <p className="text-2xl font-bold">{stats?.monthlyProgress || 0}%</p>
              </div>
              <Award className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Performers */}
      <Card>
        <CardHeader>
          <CardTitle className="text-right">أفضل الطلاب</CardTitle>
        </CardHeader>
        <CardContent>
          {stats?.topPerformers && stats.topPerformers.length > 0 ? (
            <div className="space-y-3">
              {stats.topPerformers.map((student, index) => (
                <div 
                  key={student.id} 
                  className="flex items-center justify-between p-3 bg-muted rounded-lg"
                  data-testid={`top-performer-${index}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-primary text-primary-foreground rounded-full text-sm font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium">{student.name}</p>
                      <p className="text-sm text-muted-foreground">
                        السورة الحالية: {student.currentSurah}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline">
                    {student.completedSurahs} سورة مكتملة
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              لا توجد بيانات متاحة
            </p>
          )}
        </CardContent>
      </Card>

      {/* Surah Statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="text-right">إحصائيات السور</CardTitle>
        </CardHeader>
        <CardContent>
          {stats?.surahStats && stats.surahStats.length > 0 ? (
            <div className="space-y-3">
              {stats.surahStats.map((surah, index) => (
                <div 
                  key={index}
                  className="flex items-center justify-between p-3 border rounded-lg"
                  data-testid={`surah-stats-${index}`}
                >
                  <div>
                    <p className="font-medium">{surah.surahName}</p>
                    <p className="text-sm text-muted-foreground">
                      {surah.completedStudents + surah.inProgressStudents} طالب إجمالي
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="default">
                      {surah.completedStudents} مكتمل
                    </Badge>
                    <Badge variant="secondary">
                      {surah.inProgressStudents} قيد الحفظ
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              لا توجد بيانات متاحة
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};