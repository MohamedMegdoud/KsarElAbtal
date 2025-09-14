import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { insertTeacherSchema, type InsertTeacher } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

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
import { Button } from "@/components/ui/button";

interface EditTeacherModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacherId: string | null;
  onSuccess?: () => void;
}

export const EditTeacherModal = ({
  open,
  onOpenChange,
  teacherId,
  onSuccess,
}: EditTeacherModalProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const form = useForm<InsertTeacher>({
    resolver: zodResolver(insertTeacherSchema),
    defaultValues: {
      userId: "",
      schoolId: "",
    },
  });

  // Fetch teacher details
  const { data: teacher, isLoading: isLoadingTeacher } = useQuery({
    queryKey: ["/api/teachers", teacherId],
    enabled: open && !!teacherId,
  });

  // Fetch available users with teacher role
  const { data: availableUsers } = useQuery({
    queryKey: ["/api/users", { role: "teacher" }],
    enabled: open,
  });

  // Fetch schools for selection based on user role
  const { data: schools } = useQuery({
    queryKey: ["/api/schools"],
    enabled: open,
  });

  // Update form when teacher data is loaded
  useEffect(() => {
    if (teacher) {
      const userId = teacher.userId?.id || teacher.userId;
      const schoolId = teacher.schoolId?.id || teacher.schoolId;
      if (userId) form.setValue("userId", userId);
      if (schoolId) form.setValue("schoolId", schoolId);
    }
  }, [teacher, form]);

  const updateTeacherMutation = useMutation({
    mutationFn: async (data: InsertTeacher) => {
      const response = await apiRequest("PUT", `/api/teachers/${teacherId}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teachers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/teachers", teacherId] });
      toast({
        title: "تم تحديث المعلم بنجاح",
        description: "تم تحديث بيانات المعلم بنجاح",
      });
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast({
        title: "خطأ في تحديث المعلم",
        description: error.message || "حدث خطأ أثناء تحديث بيانات المعلم",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertTeacher) => {
    updateTeacherMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="modal-edit-teacher">
        <DialogHeader>
          <DialogTitle className="text-right">تعديل بيانات المعلم</DialogTitle>
        </DialogHeader>

        {isLoadingTeacher ? (
          <div className="flex justify-center py-8">
            <div className="text-muted-foreground">جاري تحميل البيانات...</div>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {/* User Selection */}
              <FormField
                control={form.control}
                name="userId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-right block">المعلم</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value}
                      data-testid="select-user"
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر المعلم" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {/* Include current teacher's user */}
                        {teacher?.userId && (
                          <SelectItem value={teacher.userId.id || teacher.userId}>
                            {teacher.userId.name || "المعلم الحالي"} ({teacher.userId.email || ""})
                          </SelectItem>
                        )}
                        {/* Include other available users */}
                        {Array.isArray(availableUsers) && availableUsers.filter((u: any) => u.id !== (teacher?.userId?.id || teacher?.userId))
                          .map((user: any) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.name} ({user.email})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* School Selection */}
              <FormField
                control={form.control}
                name="schoolId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-right block">المدرسة</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value}
                      disabled={user?.role === "director"}
                      data-testid="select-school"
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر المدرسة" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {user?.role === "president" 
                          ? Array.isArray(schools) && schools.map((school: any) => (
                              <SelectItem key={school.id} value={school.id}>
                                {school.name} - {school.location}
                              </SelectItem>
                            ))
                          : user?.schoolId && Array.isArray(schools) && schools.filter((school: any) => school.id === user.schoolId)
                              .map((school: any) => (
                                <SelectItem key={school.id} value={school.id}>
                                  {school.name} - {school.location}
                                </SelectItem>
                              ))
                        }
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Submit Buttons */}
              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  data-testid="button-cancel"
                >
                  إلغاء
                </Button>
                <Button
                  type="submit"
                  disabled={updateTeacherMutation.isPending}
                  data-testid="button-submit"
                >
                  {updateTeacherMutation.isPending ? "جاري التحديث..." : "تحديث"}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
};