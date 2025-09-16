import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { StudentRegistrationModal } from "./StudentRegistrationModal";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Plus, Search, Filter, MoreHorizontal, Power, PowerOff } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

export const StudentsList = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);

  const { data: studentsData, isLoading } = useQuery({
    queryKey: ["/api/students", { search, status: statusFilter, schoolId: schoolFilter, page, limit: 20 }],
  });

  const { data: schoolsData } = useQuery<any>({
    queryKey: ["/api/schools"],
    enabled: user?.role === "president",
  });

  const schools = Array.isArray(schoolsData?.schools) ? schoolsData.schools : (schoolsData ?? []);

  const students = (studentsData as any)?.students || [];
  const totalPages = (studentsData as any)?.totalPages || 1;

  const getStatusBadge = (status: string) => {
    return status === "active" ? (
      <Badge className="bg-primary text-primary-foreground" data-testid="status-active">
        نشط
      </Badge>
    ) : (
      <Badge variant="secondary" data-testid="status-inactive">
        غير نشط
      </Badge>
    );
  };

  const canCreateStudent = ["president", "director", "teacher"].includes(user?.role || "");
  const canManageStudents = ["president", "director"].includes(user?.role || "");

  // Toggle student status mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async (studentId: string) => {
      return apiRequest(`/api/students/${studentId}/toggle-status`, "PATCH");
    },
    onSuccess: (data: any, studentId) => {
      // Invalidate and refetch students list with all filter combinations
      queryClient.invalidateQueries({ 
        queryKey: ["/api/students"],
        exact: false 
      });
      // Also refetch current query
      queryClient.refetchQueries({ 
        queryKey: ["/api/students", { search, status: statusFilter, schoolId: schoolFilter, page, limit: 20 }]
      });
      toast({
        title: "تم تحديث حالة الطالب",
        description: `تم ${data.status === 'active' ? 'تفعيل' : 'إلغاء تفعيل'} الطالب ${data.firstName || ''} بنجاح`,
      });
    },
    onError: () => {
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء تحديث حالة الطالب",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4" data-testid="students-loading">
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
                <div key={i} className="animate-pulse">
                  <div className="h-12 bg-muted rounded"></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="students-list">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>إدارة الطلاب</CardTitle>
              <p className="text-sm text-muted-foreground">
                عرض وإدارة الطلاب المسجلين
              </p>
            </div>
            {canCreateStudent && (
              <Button
                onClick={() => setShowRegistrationModal(true)}
                data-testid="button-add-student"
              >
                <Plus className="w-4 h-4 ml-2" />
                إضافة طالب
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="البحث عن طالب..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pr-10"
                data-testid="input-search"
              />
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40" data-testid="select-status-filter">
                <SelectValue placeholder="الحالة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الحالات</SelectItem>
                <SelectItem value="active">نشط</SelectItem>
                <SelectItem value="inactive">غير نشط</SelectItem>
              </SelectContent>
            </Select>

            {user?.role === "president" && schools.length > 0 && (
              <Select value={schoolFilter} onValueChange={setSchoolFilter}>
                <SelectTrigger className="w-48" data-testid="select-school-filter">
                  <SelectValue placeholder="المدرسة" />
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
          </div>

          {/* Students Table */}
          <div className="-mx-4 sm:mx-0 overflow-x-auto">
            <Table className="min-w-[720px] sm:min-w-0">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">رقم الطالب</TableHead>
                  <TableHead className="text-right">الاسم</TableHead>
                  <TableHead className="text-right hidden sm:table-cell">اسم الأب</TableHead>
                  <TableHead className="text-right hidden md:table-cell">المدرسة</TableHead>
                  <TableHead className="text-right hidden lg:table-cell">المستوى</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right hidden sm:table-cell">تاريخ التسجيل</TableHead>
                  {canManageStudents && <TableHead className="text-right">الإجراءات</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={canManageStudents ? 8 : 7} className="text-center py-8" data-testid="no-students">
                      <div className="flex flex-col items-center gap-2">
                        <Filter className="w-8 h-8 text-muted-foreground" />
                        <p className="text-muted-foreground">لا توجد نتائج</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  students.map((student: any) => (
                    <TableRow key={student.id} data-testid={`student-row-${student.id}`}>
                      <TableCell className="font-medium" data-testid="student-id">
                        <div className="sm:hidden text-xs text-muted-foreground mb-1">رقم الطالب</div>
                        {student.studentId}
                      </TableCell>
                      <TableCell data-testid="student-name">
                        <div className="sm:hidden text-xs text-muted-foreground mb-1">الاسم</div>
                        <div className="font-medium">{student.firstName} {student.lastName}</div>
                        <div className="sm:hidden text-sm text-muted-foreground mt-1">
                          {student.fatherName && `والد: ${student.fatherName}`}
                        </div>
                        <div className="md:hidden text-sm text-muted-foreground">
                          {student.schoolId?.name || "غير محدد"}
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell" data-testid="father-name">
                        {student.fatherName}
                      </TableCell>
                      <TableCell className="hidden md:table-cell" data-testid="school-name">
                        {student.schoolId?.name || "غير محدد"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell" data-testid="grade-level">
                        {student.gradeLevel === "primary" && "ابتدائي"}
                        {student.gradeLevel === "middle" && "متوسط"}
                        {student.gradeLevel === "secondary" && "ثانوي"}
                        {student.gradeLevel === "university" && "جامعي"}
                        {student.gradeLevel === "pre-school" && "ما قبل المدرسة"}
                      </TableCell>
                      <TableCell>
                        <div className="sm:hidden text-xs text-muted-foreground mb-1">الحالة</div>
                        {getStatusBadge(student.status)}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell" data-testid="created-date">
                        {new Date(student.createdAt).toLocaleDateString("ar-DZ")}
                      </TableCell>
                      {canManageStudents && (
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-11 w-11 p-0 sm:h-8 sm:w-8"
                                data-testid={`actions-${student.id}`}
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => toggleStatusMutation.mutate(student.id)}
                                disabled={toggleStatusMutation.isPending}
                                data-testid={`toggle-status-${student.id}`}
                              >
                                {student.status === "active" ? (
                                  <>
                                    <PowerOff className="h-4 w-4 ml-2" />
                                    إلغاء التفعيل
                                  </>
                                ) : (
                                  <>
                                    <Power className="h-4 w-4 ml-2" />
                                    تفعيل
                                  </>
                                )}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <p className="text-sm text-muted-foreground">
                صفحة {page} من {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  data-testid="button-prev-page"
                >
                  السابق
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  data-testid="button-next-page"
                >
                  التالي
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <StudentRegistrationModal
        open={showRegistrationModal}
        onOpenChange={setShowRegistrationModal}
        onSuccess={() => {
          // Refresh students list would happen automatically due to query invalidation
        }}
      />
    </div>
  );
};
