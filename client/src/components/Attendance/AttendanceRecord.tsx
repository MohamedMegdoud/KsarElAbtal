import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  Users, 
  UserCheck, 
  UserX, 
  Clock, 
  Shield,
  Calendar as CalendarIcon,
  Save,
  AlertCircle
} from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AttendanceRecordType {
  studentId: string;
  status: "present" | "absent" | "late" | "excused";
  notes?: string;
}

interface GroupsResponse {
  groups: any[];
}

interface StudentsWithAttendanceResponse {
  studentsWithAttendance: any[];
}

export const AttendanceRecord = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedGroup, setSelectedGroup] = useState("");
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecordType[]>([]);

  // Get teacher's groups
  const { data: groupsData, isLoading: groupsLoading } = useQuery({
    queryKey: ["/api/groups", { teacherId: user?.id }],
    enabled: user?.role === "teacher",
  });

  // Get students in selected group with attendance for the date
  const { data: groupAttendanceData, isLoading: attendanceLoading } = useQuery({
    queryKey: ["/api/attendance/group", selectedGroup, selectedDate.toISOString().split('T')[0]],
    queryFn: () => fetch(`/api/attendance/group/${selectedGroup}?date=${selectedDate.toISOString().split('T')[0]}`).then(res => res.json()),
    enabled: !!selectedGroup,
  });

  // Mark attendance mutation
  const markAttendanceMutation = useMutation({
    mutationFn: async (data: { groupId: string; date: string; attendanceRecords: AttendanceRecordType[] }) => {
      return apiRequest("/api/attendance/mark", "POST", data);
    },
    onSuccess: () => {
      toast({
        title: "تم حفظ الحضور",
        description: "تم تسجيل حضور الطلاب بنجاح",
      });
      // Refetch attendance data
      queryClient.invalidateQueries({ queryKey: ["/api/attendance/group", selectedGroup, selectedDate.toISOString().split('T')[0]] });
      queryClient.invalidateQueries({ queryKey: ["/api/attendance"] });
    },
    onError: () => {
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء حفظ الحضور",
        variant: "destructive",
      });
    },
  });

  const groupsResponse = groupsData as GroupsResponse | undefined;
  const groups = groupsResponse?.groups || (Array.isArray(groupsData) ? groupsData : []);
  
  const studentsResponse = groupAttendanceData as StudentsWithAttendanceResponse | undefined;
  const studentsWithAttendance = studentsResponse?.studentsWithAttendance || 
    (Array.isArray(groupAttendanceData) ? groupAttendanceData : []);

  // Initialize attendance records when group/date changes
  useEffect(() => {
    if (studentsWithAttendance.length > 0) {
      const records = studentsWithAttendance.map((item: any) => ({
        studentId: item.student.id,
        status: item.attendance?.status || "present",
        notes: item.attendance?.notes || "",
      }));
      setAttendanceRecords(records);
    }
  }, [studentsWithAttendance]);

  const updateAttendanceRecord = (studentId: string, field: keyof AttendanceRecordType, value: string) => {
    setAttendanceRecords(prev => 
      prev.map(record => 
        record.studentId === studentId 
          ? { ...record, [field]: value }
          : record
      )
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "present": return "bg-green-100 text-green-800 border-green-200";
      case "absent": return "bg-red-100 text-red-800 border-red-200";
      case "late": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "excused": return "bg-purple-100 text-purple-800 border-purple-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "present": return <UserCheck className="h-4 w-4" />;
      case "absent": return <UserX className="h-4 w-4" />;
      case "late": return <Clock className="h-4 w-4" />;
      case "excused": return <Shield className="h-4 w-4" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  const handleSaveAttendance = () => {
    if (!selectedGroup || attendanceRecords.length === 0) return;

    markAttendanceMutation.mutate({
      groupId: selectedGroup,
      date: selectedDate.toISOString().split('T')[0],
      attendanceRecords
    });
  };

  if (user?.role !== "teacher") {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">هذه الصفحة متاحة للمعلمين فقط</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6" data-testid="attendance-record">
      {/* Selection Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            تسجيل الحضور
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            {/* Date Picker */}
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">التاريخ</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start text-left font-normal"
                    data-testid="date-picker"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(selectedDate, "PPP", { locale: ar })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Group Selector */}
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">المجموعة</label>
              <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                <SelectTrigger data-testid="select-group">
                  <SelectValue placeholder="اختر المجموعة" />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((group: any) => (
                    <SelectItem key={group.id} value={group.id}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Students Attendance List */}
      {selectedGroup && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                قائمة الطلاب ({studentsWithAttendance.length})
              </CardTitle>
              <Button 
                onClick={handleSaveAttendance}
                disabled={markAttendanceMutation.isPending || attendanceRecords.length === 0}
                className="gap-2"
                data-testid="save-attendance"
              >
                <Save className="h-4 w-4" />
                {markAttendanceMutation.isPending ? "جار الحفظ..." : "حفظ الحضور"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {attendanceLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="animate-pulse border rounded-lg p-4">
                    <div className="h-6 bg-muted rounded mb-2"></div>
                    <div className="h-4 bg-muted rounded w-1/2"></div>
                  </div>
                ))}
              </div>
            ) : studentsWithAttendance.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">لا توجد طلاب في هذه المجموعة</p>
              </div>
            ) : (
              <div className="space-y-4">
                {studentsWithAttendance.map((item: any, index: number) => {
                  const record = attendanceRecords[index] || { 
                    studentId: item.student.id, 
                    status: "present", 
                    notes: "" 
                  };
                  
                  return (
                    <div key={item.student.id} className="border rounded-lg p-4 space-y-3" data-testid={`student-attendance-${item.student.id}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div>
                            <h3 className="font-medium">
                              {item.student.firstName} {item.student.lastName}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              رقم الطالب: {item.student.studentId}
                            </p>
                          </div>
                        </div>
                        <Badge className={getStatusColor(record.status)}>
                          {getStatusIcon(record.status)}
                          <span className="mr-1">
                            {record.status === "present" && "حاضر"}
                            {record.status === "absent" && "غائب"}
                            {record.status === "late" && "متأخر"}
                            {record.status === "excused" && "معذور"}
                          </span>
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Status Selector */}
                        <div>
                          <label className="text-sm font-medium mb-1 block">الحالة</label>
                          <Select 
                            value={record.status} 
                            onValueChange={(value) => updateAttendanceRecord(item.student.id, "status", value)}
                          >
                            <SelectTrigger data-testid={`status-${item.student.id}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="present">حاضر</SelectItem>
                              <SelectItem value="absent">غائب</SelectItem>
                              <SelectItem value="late">متأخر</SelectItem>
                              <SelectItem value="excused">معذور</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Notes */}
                        <div>
                          <label className="text-sm font-medium mb-1 block">ملاحظات</label>
                          <Textarea
                            placeholder="إضافة ملاحظة..."
                            value={record.notes}
                            onChange={(e) => updateAttendanceRecord(item.student.id, "notes", e.target.value)}
                            className="resize-none"
                            rows={2}
                            data-testid={`notes-${item.student.id}`}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};