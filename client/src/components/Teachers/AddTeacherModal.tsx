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

interface AddTeacherModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export const AddTeacherModal = ({
  open,
  onOpenChange,
  onSuccess,
}: AddTeacherModalProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const form = useForm<InsertTeacher>({
    resolver: zodResolver(insertTeacherSchema),
    defaultValues: {
      userId: undefined,
      schoolId: undefined,
    },
  });

  // Fetch available users with teacher role (not already assigned as teachers)
  const { data: availableUsers } = useQuery({
    queryKey: ["/api/users", { role: "teacher" }],
    enabled: open,
  });

  // Fetch schools for selection based on user role
  const { data: schools } = useQuery({
    queryKey: ["/api/schools"],
    enabled: open,
  });

  const createTeacherMutation = useMutation({
    mutationFn: async (data: InsertTeacher) => {
      const response = await apiRequest("POST", "/api/teachers", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teachers"] });
      toast({
        title: "تم إضافة المعلم بنجاح",
        description: "تم تسجيل المعلم في النظام بنجاح",
      });
      form.reset();
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast({
        title: "خطأ في إضافة المعلم",
        description: error.message || "حدث خطأ أثناء إضافة المعلم",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertTeacher) => {
    createTeacherMutation.mutate(data);
  };

  // For directors, auto-select their school
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen && user?.role === "director" && user?.schoolId) {
      form.setValue("schoolId", user.schoolId);
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="modal-add-teacher">
        <DialogHeader>
          <DialogTitle className="text-right">إضافة معلم جديد</DialogTitle>
        </DialogHeader>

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
                      {Array.isArray(availableUsers) && availableUsers.map((user: any) => (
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
                disabled={createTeacherMutation.isPending}
                data-testid="button-submit"
              >
                {createTeacherMutation.isPending ? "جاري الإضافة..." : "إضافة"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};