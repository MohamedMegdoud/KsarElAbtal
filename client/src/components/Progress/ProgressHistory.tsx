import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Download, Filter, Calendar, BookOpen, User, X } from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

interface ProgressLogEntry {
  id: string;
  studentId: {
    firstName: string;
    lastName: string;
    studentId: string;
  };
  teacherId: {
    userId: string;
  };
  surahId: {
    name: string;
    surahNumber: number;
  };
  startVerse: number;
  endVerse: number;
  activityType: "memorization" | "revision" | "tajweed" | "other";
  notes?: string;
  date: string;
  createdAt: string;
}

interface ProgressResponse {
  progressLogs: ProgressLogEntry[];
  total: number;
  page: number;
  totalPages: number;
}

const activityTypeLabels = {
  memorization: "حفظ",
  revision: "مراجعة", 
  tajweed: "تجويد",
  other: "أخرى",
};

const activityTypeColors = {
  memorization: "default",
  revision: "secondary",
  tajweed: "outline", 
  other: "destructive",
} as const;

export const ProgressHistory = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState("all");
  const [selectedSurah, setSelectedSurah] = useState("all");
  const [selectedActivity, setSelectedActivity] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedSchool, setSelectedSchool] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const { data: progressData, isLoading } = useQuery<ProgressResponse>({
    queryKey: [
      "/api/progress",
      {
        page: currentPage,
        limit: 20,
        studentId: selectedStudent === "all" ? undefined : selectedStudent,
        surahId: selectedSurah === "all" ? undefined : selectedSurah,
        activityType: selectedActivity === "all" ? undefined : selectedActivity,
        startDate: dateFrom || undefined,
        endDate: dateTo || undefined,
        schoolId: user?.role === "president" ? (selectedSchool === "all" ? undefined : selectedSchool) : undefined,
      }
    ],
  });

  const { data: students } = useQuery<Array<{id: string, firstName: string, lastName: string, studentId: string}>>({
    queryKey: ["/api/students"],
  });

  const { data: surahs } = useQuery<Array<{id: string, name: string, surahNumber: number}>>({
    queryKey: ["/api/surahs"],
  });

  const { data: schools } = useQuery<Array<{id: string, name: string}>>({
    queryKey: ["/api/schools"],
    enabled: user?.role === "president",
  });

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedStudent("all");
    setSelectedSurah("all");
    setSelectedActivity("all");
    setDateFrom("");
    setDateTo("");
    setSelectedSchool("all");
    setCurrentPage(1);
  };

  const handleExport = () => {
    // Export functionality to be implemented
    console.log("Exporting progress history...");
  };

  // Filter progress logs based on search query
  const filteredLogs = progressData?.progressLogs.filter(log => {
    const studentName = `${log.studentId.firstName} ${log.studentId.lastName} ${log.studentId.studentId}`.toLowerCase();
    const surahName = log.surahId.name.toLowerCase();
    const query = searchQuery.toLowerCase();
    
    return studentName.includes(query) || 
           surahName.includes(query) ||
           (log.notes && log.notes.toLowerCase().includes(query));
  });

  return (
    <div className="space-y-6 rtl" dir="rtl">
      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-right">
            <Search className="h-5 w-5" />
            البحث والفلاتر
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              type="text"
              placeholder="البحث في الطلاب، السور، أو الملاحظات..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="search-progress"
            />
          </div>

          {/* Filters Row 1 */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <Select value={selectedStudent} onValueChange={setSelectedStudent}>
              <SelectTrigger data-testid="filter-student">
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

            <Select value={selectedSurah} onValueChange={setSelectedSurah}>
              <SelectTrigger data-testid="filter-surah">
                <SelectValue placeholder="اختر السورة" />
              </SelectTrigger>
              <SelectContent className="max-h-[300px]">
                <SelectItem value="all">جميع السور</SelectItem>
                {Array.isArray(surahs) && surahs.map((surah) => (
                  <SelectItem key={surah.id} value={surah.id}>
                    {surah.surahNumber}. {surah.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedActivity} onValueChange={setSelectedActivity}>
              <SelectTrigger data-testid="filter-activity">
                <SelectValue placeholder="نوع النشاط" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الأنشطة</SelectItem>
                <SelectItem value="memorization">حفظ</SelectItem>
                <SelectItem value="revision">مراجعة</SelectItem>
                <SelectItem value="tajweed">تجويد</SelectItem>
                <SelectItem value="other">أخرى</SelectItem>
              </SelectContent>
            </Select>

            {user?.role === "president" && (
              <Select value={selectedSchool} onValueChange={setSelectedSchool}>
                <SelectTrigger data-testid="filter-school">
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
          </div>

          {/* Date Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">من تاريخ</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                data-testid="filter-date-from"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">إلى تاريخ</label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                data-testid="filter-date-to"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              onClick={handleClearFilters}
              variant="outline"
              size="sm"
              data-testid="clear-filters"
            >
              <X className="h-4 w-4 mr-2" />
              مسح الفلاتر
            </Button>
            <Button
              onClick={handleExport}
              variant="outline"
              size="sm"
              data-testid="export-progress"
            >
              <Download className="h-4 w-4 mr-2" />
              تصدير النتائج
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Progress History Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              سجل التقدم القرآني
            </CardTitle>
            <div className="text-sm text-muted-foreground">
              {progressData?.total || 0} سجل - صفحة {progressData?.page || 1} من {progressData?.totalPages || 1}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-16 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : filteredLogs && filteredLogs.length > 0 ? (
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">الطالب</TableHead>
                    <TableHead className="text-right">السورة</TableHead>
                    <TableHead className="text-right">الآيات</TableHead>
                    <TableHead className="text-right">النشاط</TableHead>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">الملاحظات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log, index) => (
                    <TableRow key={log.id} data-testid={`progress-row-${index}`}>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {log.studentId.firstName} {log.studentId.lastName}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {log.studentId.studentId}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">
                          {log.surahId.surahNumber}. {log.surahId.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">
                          {log.startVerse === log.endVerse 
                            ? `الآية ${log.startVerse}`
                            : `الآيات ${log.startVerse}-${log.endVerse}`
                          }
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={activityTypeColors[log.activityType]}>
                          {activityTypeLabels[log.activityType]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {format(new Date(log.date), "dd/MM/yyyy", { locale: ar })}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm max-w-48 truncate">
                          {log.notes || "-"}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {progressData && progressData.totalPages > 1 && (
                <div className="flex items-center justify-between pt-4">
                  <div className="text-sm text-muted-foreground">
                    عرض {(progressData.page - 1) * 20 + 1} إلى {Math.min(progressData.page * 20, progressData.total)} من {progressData.total}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      variant="outline"
                      size="sm"
                      data-testid="prev-page"
                    >
                      السابق
                    </Button>
                    <Button
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={currentPage === progressData.totalPages}
                      variant="outline"
                      size="sm"
                      data-testid="next-page"
                    >
                      التالي
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">لا توجد سجلات</h3>
              <p className="mt-1 text-sm text-gray-500">
                لم يتم العثور على سجلات تقدم تطابق المعايير المحددة.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};