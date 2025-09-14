import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, School, Users, BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { AddTeacherModal } from "./AddTeacherModal";
import { EditTeacherModal } from "./EditTeacherModal";
import { DeleteTeacherDialog } from "./DeleteTeacherDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/contexts/AuthContext";
interface TeacherWithStats {
  id: string;
  userId: {
    id: string;
    name: string;
    username: string;
    email: string;
  };
  schoolId: {
    id: string;
    name: string;
    location: string;
  };
  groupCount: number;
  studentCount: number;
  createdAt: string;
}

interface TeachersResponse {
  teachers: TeacherWithStats[];
  total: number;
  page: number;
  totalPages: number;
}

export default function TeachersList() {
  const { user, isLoading: authLoading } = useAuth();
  const [search, setSearch] = useState("");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [page, setPage] = useState(1);
  
  
  // Modal state management
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);
  const [selectedTeacherName, setSelectedTeacherName] = useState("");

  const { data: teachersData, isLoading, error } = useQuery({
    queryKey: ["/api/teachers", { search, schoolId: schoolFilter !== "all" ? schoolFilter : undefined, page, limit: 20 }],
    enabled: !authLoading && (user?.role === "president" || user?.role === "director"),
  });
  

  const { data: schools } = useQuery({
    queryKey: ["/api/schools"],
    enabled: !authLoading && user?.role === "president",
  });

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getStatusBadge = (groupCount: number, studentCount: number) => {
    if (groupCount === 0) {
      return (
        <Badge variant="secondary" data-testid="status-no-groups">
          بدون مجموعات
        </Badge>
      );
    }
    return (
      <Badge className="bg-primary text-primary-foreground" data-testid="status-active">
        نشط ({groupCount} مجموعة)
      </Badge>
    );
  };

  if (authLoading || isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    );
  }

  // Access denied for users without proper role
  if (user?.role !== "president" && user?.role !== "director") {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">إدارة المعلمين</h2>
          <p className="text-muted-foreground">
            عرض وإدارة المعلمين في المدارس
          </p>
        </div>
        <Alert>
          <AlertDescription>
            عذراً، لا تملك صلاحية للوصول إلى صفحة إدارة المعلمين. هذه الصفحة متاحة فقط للرئيس ومديري المدارس.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (error) {
    return (
      <Alert>
        <AlertDescription>
          حدث خطأ في تحميل بيانات المعلمين. يرجى المحاولة مرة أخرى.
        </AlertDescription>
      </Alert>
    );
  }

  const teachers = (teachersData as TeachersResponse)?.teachers || [];
  const totalPages = (teachersData as TeachersResponse)?.totalPages || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">إدارة المعلمين</h2>
          <p className="text-muted-foreground">
            عرض وإدارة المعلمين في المدارس
          </p>
        </div>
        {(user?.role === "president" || user?.role === "director") && (
          <Button 
            onClick={() => setShowAddModal(true)}
            data-testid="button-add-teacher"
          >
            <Plus className="w-4 h-4 ml-2" />
            إضافة معلم
          </Button>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-1">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي المعلمين</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-teachers">
              {(teachersData as TeachersResponse)?.total || 0}
            </div>
          </CardContent>
        </Card>
        
        {/* TODO: Implement efficient aggregation for these stats
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي المجموعات</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-groups">
              {teachers.reduce((sum, teacher) => sum + teacher.groupCount, 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي الطلاب</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-students">
              {teachers.reduce((sum, teacher) => sum + teacher.studentCount, 0)}
            </div>
          </CardContent>
        </Card>
        */}
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>المعلمون</CardTitle>
          <CardDescription>
            قائمة بجميع المعلمين في النظام
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="البحث عن معلم..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1); // Reset page when searching
                }}
                className="pr-10"
                data-testid="input-search"
              />
            </div>

            {user?.role === "president" && schools && Array.isArray(schools) && (
              <Select 
                value={schoolFilter} 
                onValueChange={(value) => {
                  setSchoolFilter(value);
                  setPage(1); // Reset page when filtering
                }}
              >
                <SelectTrigger className="w-48" data-testid="select-school-filter">
                  <SelectValue placeholder="المدرسة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المدارس</SelectItem>
                  {(schools as any[]).map((school: any) => (
                    <SelectItem key={school.id || school._id} value={school.id || school._id}>
                      {school.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Teachers Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">المعلم</TableHead>
                  <TableHead className="text-right">المدرسة</TableHead>
                  <TableHead className="text-right">المجموعات</TableHead>
                  <TableHead className="text-right">الطلاب</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">تاريخ الانضمام</TableHead>
                  <TableHead className="text-right">الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teachers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <Users className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">لا توجد معلمين</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  teachers.map((teacher: TeacherWithStats) => (
                    <TableRow key={teacher.id} data-testid={`row-teacher-${teacher.id}`}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarFallback className="bg-primary text-primary-foreground">
                              {getInitials(teacher.userId.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium" data-testid={`text-teacher-name-${teacher.id}`}>
                              {teacher.userId.name}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {teacher.userId.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <School className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{teacher.schoolId.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {teacher.schoolId.location}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-4 w-4 text-muted-foreground" />
                          <span data-testid={`text-groups-${teacher.id}`}>
                            {teacher.groupCount}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span data-testid={`text-students-${teacher.id}`}>
                            {teacher.studentCount}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(teacher.groupCount, teacher.studentCount)}
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">
                          {new Date(teacher.createdAt).toLocaleDateString("ar-SA")}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              setSelectedTeacherId(teacher.id);
                              // TODO: Implement view teacher details
                              console.log("View teacher:", teacher.id);
                            }}
                            data-testid={`button-view-${teacher.id}`}
                          >
                            عرض
                          </Button>
                          {(user?.role === "president" || user?.role === "director") && (
                            <>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  setSelectedTeacherId(teacher.id);
                                  setShowEditModal(true);
                                }}
                                data-testid={`button-edit-${teacher.id}`}
                              >
                                تعديل
                              </Button>
                              <Button 
                                variant="destructive" 
                                size="sm"
                                onClick={() => {
                                  setSelectedTeacherId(teacher.id);
                                  setSelectedTeacherName(teacher.userId.name);
                                  setShowDeleteDialog(true);
                                }}
                                data-testid={`button-delete-${teacher.id}`}
                              >
                                حذف
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-4">
              <div className="text-sm text-muted-foreground">
                صفحة {page} من {totalPages}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1}
                  data-testid="button-prev-page"
                >
                  <ChevronRight className="h-4 w-4" />
                  السابق
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page + 1)}
                  disabled={page >= totalPages}
                  data-testid="button-next-page"
                >
                  التالي
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      <AddTeacherModal
        open={showAddModal}
        onOpenChange={setShowAddModal}
        onSuccess={() => {
          // Refresh the teachers list
          window.location.reload();
        }}
      />

      <EditTeacherModal
        open={showEditModal}
        onOpenChange={setShowEditModal}
        teacherId={selectedTeacherId}
        onSuccess={() => {
          // Refresh the teachers list
          window.location.reload();
        }}
      />

      <DeleteTeacherDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        teacherId={selectedTeacherId}
        teacherName={selectedTeacherName}
        onSuccess={() => {
          // Refresh the teachers list
          window.location.reload();
        }}
      />
    </div>
  );
}