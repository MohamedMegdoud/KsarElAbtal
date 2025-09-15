import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { insertGroupSchema, type InsertGroup } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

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

interface EditGroupModalProps {
  group: GroupWithStats;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const DAYS_OF_WEEK = [
  { value: "sunday", label: "الأحد" },
  { value: "monday", label: "الاثنين" },
  { value: "tuesday", label: "الثلاثاء" },
  { value: "wednesday", label: "الأربعاء" },
  { value: "thursday", label: "الخميس" },
  { value: "friday", label: "الجمعة" },
  { value: "saturday", label: "السبت" },
];

export const EditGroupModal = ({
  group,
  open,
  onOpenChange,
  onSuccess,
}: EditGroupModalProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const form = useForm<InsertGroup & { selectedDays: string[] }>({
    resolver: zodResolver(insertGroupSchema.extend({
      selectedDays: insertGroupSchema.shape.scheduleDays,
    })),
    defaultValues: {
      name: "",
      teacherId: "",
      schoolId: "",
      scheduleDays: [],
      scheduleTimes: "",
      selectedDays: [],
    },
  });

  // Populate form with existing group data
  useEffect(() => {
    if (group && open) {
      form.reset({
        name: group.name,
        teacherId: group.teacherId.id,
        schoolId: group.schoolId.id,
        scheduleDays: group.scheduleDays,
        scheduleTimes: group.scheduleTimes,
        selectedDays: group.scheduleDays,
      });
    }
  }, [group, open, form]);

  // Fetch schools for selection (presidents only)
  const { data: schools } = useQuery<any[]>({
    queryKey: ["/api/schools"],
    enabled: open && user?.role === "president",
  });

  // Fetch teachers for selection
  const { data: teachersData } = useQuery<any>({
    queryKey: ["/api/teachers"],
    enabled: open,
  });

  const updateGroupMutation = useMutation({
    mutationFn: async (data: Partial<InsertGroup>) => {
      const response = await apiRequest("PUT", `/api/groups/${group.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      toast({
        title: "تم تحديث المجموعة بنجاح",
        description: "تم حفظ التغييرات بنجاح",
      });
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast({
        title: "خطأ في تحديث المجموعة",
        description: error.message || "حدث خطأ أثناء تحديث المجموعة",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: InsertGroup & { selectedDays: string[] }) => {
    const updateData: Partial<InsertGroup> = {
      name: data.name,
      scheduleDays: data.selectedDays,
      scheduleTimes: data.scheduleTimes,
    };

    // Only include teacherId and schoolId if user has permission to change them
    if (user?.role === "president" || user?.role === "director") {
      updateData.teacherId = data.teacherId;
      if (user?.role === "president") {
        updateData.schoolId = data.schoolId;
      }
    }

    updateGroupMutation.mutate(updateData);
  };

  const selectedDays = form.watch("selectedDays") || [];

  const addDay = (day: string) => {
    if (!selectedDays.includes(day)) {
      const newDays = [...selectedDays, day];
      form.setValue("selectedDays", newDays);
    }
  };

  const removeDay = (day: string) => {
    const newDays = selectedDays.filter(d => d !== day);
    form.setValue("selectedDays", newDays);
  };

  const availableTeachers = teachersData?.teachers?.filter((teacher: any) => {
    if (user?.role === "director") {
      return teacher.schoolId?.id === user.schoolId;
    }
    const selectedSchoolId = form.watch("schoolId");
    return !selectedSchoolId || teacher.schoolId?.id === selectedSchoolId;
  }) || [];

  const canEditTeacher = user?.role === "president" || user?.role === "director";
  const canEditSchool = user?.role === "president";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-right">تعديل المجموعة</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            {/* Group Name */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-right block">اسم المجموعة</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="اسم المجموعة"
                      {...field}
                      data-testid="input-edit-group-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* School Selection (for presidents only) */}
            {canEditSchool && (
              <FormField
                control={form.control}
                name="schoolId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-right block">المدرسة</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value}
                      data-testid="select-edit-school"
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر المدرسة" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Array.isArray(schools) && schools.map((school: any) => (
                          <SelectItem key={school.id} value={school.id}>
                            {school.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Teacher Selection */}
            {canEditTeacher ? (
              <FormField
                control={form.control}
                name="teacherId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-right block">المعلم</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value}
                      data-testid="select-edit-teacher"
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر المعلم" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {availableTeachers.map((teacher: any) => (
                          <SelectItem key={teacher.id} value={teacher.id}>
                            {teacher.userId?.name} - {teacher.schoolId?.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <div>
                <FormLabel className="text-right block text-sm font-medium text-gray-700 dark:text-gray-300">
                  المعلم
                </FormLabel>
                <div className="mt-1 p-3 bg-gray-100 dark:bg-gray-800 rounded-md">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {group.teacherId.userId.name}
                  </p>
                </div>
              </div>
            )}

            {/* Schedule Days */}
            <FormField
              control={form.control}
              name="selectedDays"
              render={() => (
                <FormItem>
                  <FormLabel className="text-right block">أيام الدراسة</FormLabel>
                  <div className="space-y-2">
                    <Select onValueChange={addDay}>
                      <SelectTrigger data-testid="select-edit-add-day">
                        <SelectValue placeholder="إضافة يوم" />
                      </SelectTrigger>
                      <SelectContent>
                        {DAYS_OF_WEEK.filter(day => !selectedDays.includes(day.value)).map((day) => (
                          <SelectItem key={day.value} value={day.value}>
                            {day.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {selectedDays.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {selectedDays.map((day) => {
                          const dayLabel = DAYS_OF_WEEK.find(d => d.value === day)?.label || day;
                          return (
                            <Badge key={day} variant="secondary" className="gap-1">
                              {dayLabel}
                              <button
                                type="button"
                                onClick={() => removeDay(day)}
                                className="ml-1 hover:bg-gray-200 rounded"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Schedule Times */}
            <FormField
              control={form.control}
              name="scheduleTimes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-right block">أوقات الدراسة</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="مثال: 8:00 ص - 10:00 ص"
                      {...field}
                      data-testid="input-edit-schedule-times"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Submit Button */}
            <div className="flex gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1"
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                disabled={updateGroupMutation.isPending}
                className="flex-1"
                data-testid="button-update-group"
              >
                {updateGroupMutation.isPending ? "جاري الحفظ..." : "حفظ التغييرات"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};