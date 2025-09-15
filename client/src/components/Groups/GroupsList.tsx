import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, Users, Clock, School, User, Calendar } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { CreateGroupModal } from "./CreateGroupModal";
import { EditGroupModal } from "./EditGroupModal";
import { DeleteGroupDialog } from "./DeleteGroupDialog";

interface GroupWithStats {
  id: string;
  name: string;
  teacherId: {
    id: string;
    userId: {
      id: string;
      name: string;
      username: string;
      email: string;
    };
  };
  schoolId: {
    id: string;
    name: string;
    location: string;
  };
  scheduleDays: string[];
  scheduleTimes: string;
  studentCount: number;
  createdAt: string;
}

interface GroupsResponse {
  groups: GroupWithStats[];
  total: number;
  page: number;
  totalPages: number;
}

export const GroupsList = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [schoolFilter, setSchoolFilter] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [page, setPage] = useState(1);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupWithStats | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<GroupWithStats | null>(null);

  // Fetch groups with filters
  const { data: groupsData, isLoading } = useQuery<GroupsResponse>({
    queryKey: ["/api/groups", { search, schoolFilter, teacherFilter, page }],
  });

  // Fetch schools for filtering (for presidents)
  const { data: schools } = useQuery<any[]>({
    queryKey: ["/api/schools"],
    enabled: user?.role === "president",
  });

  // Fetch teachers for filtering
  const { data: teachersData } = useQuery<any>({
    queryKey: ["/api/teachers"],
    enabled: user?.role === "president" || user?.role === "director",
  });

  const stats = {
    totalGroups: groupsData?.total || 0,
    totalStudents: groupsData?.groups?.reduce((sum, group) => sum + group.studentCount, 0) || 0,
    averageSize: groupsData?.groups?.length > 0 
      ? Math.round((groupsData.groups.reduce((sum, group) => sum + group.studentCount, 0) / groupsData.groups.length) * 10) / 10
      : 0,
    activeGroups: groupsData?.groups?.filter(group => group.studentCount > 0).length || 0,
  };

  const handleEdit = (group: GroupWithStats) => {
    setEditingGroup(group);
  };

  const handleDelete = (group: GroupWithStats) => {
    setDeletingGroup(group);
  };

  const formatSchedule = (days: string[], times: string) => {
    const arabicDays: { [key: string]: string } = {
      'sunday': 'الأحد',
      'monday': 'الاثنين', 
      'tuesday': 'الثلاثاء',
      'wednesday': 'الأربعاء',
      'thursday': 'الخميس',
      'friday': 'الجمعة',
      'saturday': 'السبت'
    };
    
    const translatedDays = days.map(day => arabicDays[day.toLowerCase()] || day);
    return `${translatedDays.join(', ')} - ${times}`;
  };

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">إجمالي المجموعات</p>
                <p className="text-2xl font-bold">{stats.totalGroups}</p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">إجمالي الطلاب</p>
                <p className="text-2xl font-bold">{stats.totalStudents}</p>
              </div>
              <User className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">متوسط حجم المجموعة</p>
                <p className="text-2xl font-bold">{stats.averageSize}</p>
              </div>
              <School className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">المجموعات النشطة</p>
                <p className="text-2xl font-bold">{stats.activeGroups}</p>
              </div>
              <Clock className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Header and Controls */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-xl">قائمة المجموعات</CardTitle>
            <Button 
              onClick={() => setIsCreateModalOpen(true)}
              className="gap-2"
              data-testid="button-create-group"
            >
              <Plus className="h-4 w-4" />
              إضافة مجموعة جديدة
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="البحث في المجموعات..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pr-10"
                  data-testid="input-search-groups"
                />
              </div>
            </div>

            {/* School Filter (for presidents) */}
            {user?.role === "president" && (
              <Select value={schoolFilter || "all"} onValueChange={(value) => setSchoolFilter(value === "all" ? "" : value)}>
                <SelectTrigger className="w-full md:w-48" data-testid="select-school-filter">
                  <SelectValue placeholder="جميع المدارس" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المدارس</SelectItem>
                  {Array.isArray(schools) && schools.map((school: any) => (
                    <SelectItem key={school.id} value={school.id}>
                      {school.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* Teacher Filter */}
            {(user?.role === "president" || user?.role === "director") && (
              <Select value={teacherFilter || "all"} onValueChange={(value) => setTeacherFilter(value === "all" ? "" : value)}>
                <SelectTrigger className="w-full md:w-48" data-testid="select-teacher-filter">
                  <SelectValue placeholder="جميع المعلمين" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المعلمين</SelectItem>
                  {Array.isArray(teachersData?.teachers) && teachersData.teachers.map((teacher: any) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.userId?.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Groups List */}
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : !groupsData?.groups?.length ? (
            <div className="text-center py-12" data-testid="no-groups-message">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
                لا توجد مجموعات
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                ابدأ بإضافة مجموعة جديدة للطلاب
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {groupsData.groups.map((group) => (
                <Card key={group.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      {/* Group Header */}
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold text-lg text-gray-900 dark:text-white">
                            {group.name}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            المعلم: {group.teacherId.userId.name}
                          </p>
                        </div>
                        <Badge variant={group.studentCount > 0 ? "default" : "secondary"}>
                          {group.studentCount} طالب
                        </Badge>
                      </div>

                      {/* School Info */}
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <School className="h-4 w-4" />
                        {group.schoolId.name}
                      </div>

                      {/* Schedule */}
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <Calendar className="h-4 w-4" />
                        {formatSchedule(group.scheduleDays, group.scheduleTimes)}
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2 pt-4 border-t">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(group)}
                          className="flex-1"
                          data-testid={`button-edit-group-${group.id}`}
                        >
                          تعديل
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(group)}
                          className="flex-1 text-red-600 hover:text-red-700"
                          data-testid={`button-delete-group-${group.id}`}
                        >
                          حذف
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Pagination */}
          {groupsData && groupsData.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <Button
                variant="outline"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                السابق
              </Button>
              <span className="flex items-center px-4 text-sm text-gray-600 dark:text-gray-300">
                صفحة {page} من {groupsData.totalPages}
              </span>
              <Button
                variant="outline"
                onClick={() => setPage(p => Math.min(groupsData.totalPages, p + 1))}
                disabled={page === groupsData.totalPages}
              >
                التالي
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      <CreateGroupModal
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
      />
      
      {editingGroup && (
        <EditGroupModal
          group={editingGroup}
          open={!!editingGroup}
          onOpenChange={(open) => !open && setEditingGroup(null)}
        />
      )}

      {deletingGroup && (
        <DeleteGroupDialog
          group={deletingGroup}
          open={!!deletingGroup}
          onOpenChange={(open) => !open && setDeletingGroup(null)}
        />
      )}
    </div>
  );
};