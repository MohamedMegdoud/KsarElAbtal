import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  Search, 
  Filter,
  Calendar as CalendarIcon,
  ChevronLeft, 
  ChevronRight,
  Download,
  UserCheck,
  UserX,
  Clock,
  Shield
} from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

interface AttendanceResponse {
  attendance: any[];
  totalPages: number;
  total: number;
}

interface GroupsResponse {
  groups: any[];
}

interface SchoolsResponse {
  schools: any[];
}

export const AttendanceHistory = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [groupFilter, setGroupFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<Date | undefined>();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);

  // Get attendance records
  const { data: attendanceData, isLoading } = useQuery({
    queryKey: ["/api/attendance", {
      search: searchQuery,
      status: statusFilter !== "all" ? statusFilter : undefined,
      groupId: groupFilter !== "all" ? groupFilter : undefined,
      schoolId: schoolFilter !== "all" ? schoolFilter : undefined,
      date: dateFilter?.toISOString().split('T')[0],
      page: currentPage,
      limit: pageSize
    }],
  });

  // Get groups for filtering
  const { data: groupsData } = useQuery({
    queryKey: ["/api/groups"],
    enabled: user?.role !== "student",
  });

  // Get schools for presidents
  const { data: schoolsData } = useQuery({
    queryKey: ["/api/schools"],
    enabled: user?.role === "president",
  });

  const attendanceResponse = attendanceData as AttendanceResponse | undefined;
  const attendance = attendanceResponse?.attendance || (Array.isArray(attendanceData) ? attendanceData : []);
  const totalPages = attendanceResponse?.totalPages || 1;
  const total = attendanceResponse?.total || 0;

  const groupsResponse = groupsData as GroupsResponse | undefined;
  const groups = groupsResponse?.groups || (Array.isArray(groupsData) ? groupsData : []);
  
  const schoolsResponse = schoolsData as SchoolsResponse | undefined;
  const schools = schoolsResponse?.schools || (Array.isArray(schoolsData) ? schoolsData : []);

  const getStatusBadge = (status: string) => {
    const configs = {
      present: { 
        label: "حاضر", 
        variant: "default" as const, 
        icon: <UserCheck className="h-3 w-3" />,
        className: "bg-green-100 text-green-800 border-green-200"
      },
      absent: { 
        label: "غائب", 
        variant: "destructive" as const, 
        icon: <UserX className="h-3 w-3" />,
        className: "bg-red-100 text-red-800 border-red-200"
      },
      late: { 
        label: "متأخر", 
        variant: "secondary" as const, 
        icon: <Clock className="h-3 w-3" />,
        className: "bg-yellow-100 text-yellow-800 border-yellow-200"
      },
      excused: { 
        label: "معذور", 
        variant: "outline" as const, 
        icon: <Shield className="h-3 w-3" />,
        className: "bg-purple-100 text-purple-800 border-purple-200"
      }
    };

    const config = configs[status as keyof typeof configs];
    if (!config) return null;

    return (
      <Badge className={config.className}>
        {config.icon}
        <span className="mr-1">{config.label}</span>
      </Badge>
    );
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setGroupFilter("all");
    setSchoolFilter("all");
    setDateFilter(undefined);
    setCurrentPage(1);
  };

  if (isLoading) {
    return (
      <div className="space-y-6" data-testid="attendance-history-loading">
        {/* Loading skeleton */}
        <Card>
          <CardHeader>
            <div className="animate-pulse">
              <div className="h-6 bg-muted rounded w-1/4 mb-2"></div>
              <div className="h-4 bg-muted rounded w-1/2"></div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse border rounded-lg p-4">
                  <div className="h-6 bg-muted rounded mb-2"></div>
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="attendance-history">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            فلترة سجل الحضور
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div className="space-y-2">
              <label className="text-sm font-medium">البحث في الطلاب</label>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="اسم الطالب..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pr-10"
                  data-testid="search-students"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">الحالة</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger data-testid="filter-status">
                  <SelectValue placeholder="جميع الحالات" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  <SelectItem value="present">حاضر</SelectItem>
                  <SelectItem value="absent">غائب</SelectItem>
                  <SelectItem value="late">متأخر</SelectItem>
                  <SelectItem value="excused">معذور</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Group Filter */}
            {user?.role !== "student" && groups.length > 0 && (
              <div className="space-y-2">
                <label className="text-sm font-medium">المجموعة</label>
                <Select value={groupFilter} onValueChange={setGroupFilter}>
                  <SelectTrigger data-testid="filter-group">
                    <SelectValue placeholder="جميع المجموعات" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع المجموعات</SelectItem>
                    {groups.map((group: any) => (
                      <SelectItem key={group.id} value={group.id}>
                        {group.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* School Filter for Presidents */}
            {user?.role === "president" && schools.length > 0 && (
              <div className="space-y-2">
                <label className="text-sm font-medium">المدرسة</label>
                <Select value={schoolFilter} onValueChange={setSchoolFilter}>
                  <SelectTrigger data-testid="filter-school">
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
              </div>
            )}

            {/* Date Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium">التاريخ</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start text-left font-normal"
                    data-testid="filter-date"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateFilter ? format(dateFilter, "PPP", { locale: ar }) : "جميع التواريخ"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateFilter}
                    onSelect={setDateFilter}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="flex justify-between items-center mt-4">
            <Button variant="outline" onClick={clearFilters} data-testid="clear-filters">
              مسح الفلاتر
            </Button>
            <Button variant="outline" className="gap-2" data-testid="export-attendance">
              <Download className="h-4 w-4" />
              تصدير النتائج
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>سجل الحضور ({total} سجل)</CardTitle>
            <div className="text-sm text-muted-foreground">
              صفحة {currentPage} من {totalPages}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {attendance.length === 0 ? (
            <div className="text-center py-12">
              <CalendarIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">لا توجد سجلات حضور تطابق المعايير المحددة</p>
            </div>
          ) : (
            <div className="space-y-4">
              {attendance.map((record: any) => (
                <div 
                  key={record.id} 
                  className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                  data-testid={`attendance-record-${record.id}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-4">
                      <div>
                        <h3 className="font-medium">
                          {record.studentId?.firstName} {record.studentId?.lastName}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          رقم الطالب: {record.studentId?.studentId}
                        </p>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <p>المجموعة: {record.groupId?.name}</p>
                        <p>التاريخ: {format(new Date(record.date), "PPP", { locale: ar })}</p>
                      </div>
                    </div>
                    {getStatusBadge(record.status)}
                  </div>
                  
                  {record.notes && (
                    <div className="mt-3 p-3 bg-muted rounded-md">
                      <p className="text-sm"><strong>ملاحظات:</strong> {record.notes}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-muted-foreground">
                عرض {((currentPage - 1) * pageSize) + 1} إلى {Math.min(currentPage * pageSize, total)} من {total} سجل
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  data-testid="prev-page"
                >
                  <ChevronRight className="h-4 w-4" />
                  السابق
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  data-testid="next-page"
                >
                  التالي
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};