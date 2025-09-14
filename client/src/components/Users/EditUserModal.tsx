import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";

const editUserSchema = z.object({
  name: z.string().min(2, "الاسم يجب أن يحتوي على حرفين على الأقل"),
  username: z.string().min(3, "اسم المستخدم يجب أن يحتوي على 3 أحرف على الأقل"),
  email: z.string().email("يرجى إدخال بريد إلكتروني صحيح"),
  password: z.string().optional(), // Optional for editing
  role: z.enum(["director", "teacher"], {
    required_error: "يرجى اختيار الدور",
  }),
  schoolId: z.string().optional(),
});

type EditUserFormData = z.infer<typeof editUserSchema>;

interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  role: "president" | "director" | "teacher" | "student";
  schoolId?: string;
}

interface EditUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export const EditUserModal = ({ open, onOpenChange, user }: EditUserModalProps) => {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<EditUserFormData>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      name: "",
      username: "",
      email: "",
      password: "",
      role: "teacher",
      schoolId: "",
    },
  });

  // Fetch schools for school selection
  const { data: schools } = useQuery<any[]>({
    queryKey: ["/api/schools"],
    enabled: open && currentUser?.role === "president",
  });

  // Reset form when user changes or modal opens
  useEffect(() => {
    if (open && user) {
      form.reset({
        name: user.name,
        username: user.username,
        email: user.email,
        password: "", // Leave password empty
        role: user.role as any,
        schoolId: user.schoolId || "",
      });
    }
  }, [form, user, open]);

  const editUserMutation = useMutation({
    mutationFn: (data: EditUserFormData) => {
      // Remove empty password from update
      const updateData = { ...data };
      if (!updateData.password || updateData.password.trim() === "") {
        delete updateData.password;
      }
      
      return apiRequest("PUT", `/api/users/${user.id}`, updateData);
    },
    onSuccess: () => {
      toast({
        title: "تم تحديث المستخدم بنجاح",
        description: "تم حفظ التغييرات على حساب المستخدم",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "خطأ في تحديث المستخدم",
        description: error?.message || "حدث خطأ أثناء تحديث بيانات المستخدم",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: EditUserFormData) => {
    try {
      // Set school ID based on user role and current user
      let finalData = { ...data };
      
      if (data.role === "teacher" || data.role === "director") {
        if (currentUser?.role === "president") {
          // Presidents must select a school
          if (!data.schoolId) {
            form.setError("schoolId", { message: "يرجى اختيار المدرسة" });
            return;
          }
        } else if (currentUser?.role === "director") {
          // Directors can only assign users to their own school
          finalData.schoolId = currentUser.schoolId!;
        }
      }

      await editUserMutation.mutateAsync(finalData);
    } catch (error) {
      // Error handling is done in the mutation
    }
  };

  const watchedRole = form.watch("role");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" data-testid="modal-edit-user">
        <DialogHeader>
          <DialogTitle>تعديل بيانات المستخدم</DialogTitle>
          <DialogDescription>
            تحديث معلومات المستخدم وصلاحياته
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Name Field */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>الاسم الكامل *</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="أدخل الاسم الكامل"
                      data-testid="input-edit-user-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Username Field */}
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>اسم المستخدم *</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="أدخل اسم المستخدم"
                      data-testid="input-edit-user-username"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Email Field */}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>البريد الإلكتروني *</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="email"
                      placeholder="أدخل البريد الإلكتروني"
                      data-testid="input-edit-user-email"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Password Field */}
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>كلمة المرور الجديدة (اختياري)</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="password"
                      placeholder="اتركه فارغاً للاحتفاظ بكلمة المرور الحالية"
                      data-testid="input-edit-user-password"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Role Field - Only if current user can change roles */}
            {(currentUser?.role === "president" || user.role !== "president") && (
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>الدور *</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={user.role === "president"} // Can't change president role
                      data-testid="select-edit-user-role"
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر الدور" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {currentUser?.role === "president" && (
                          <SelectItem value="director">مدير المدرسة</SelectItem>
                        )}
                        <SelectItem value="teacher">معلم</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* School Field - Only for presidents and when role requires school */}
            {currentUser?.role === "president" && (watchedRole === "teacher" || watchedRole === "director") && (
              <FormField
                control={form.control}
                name="schoolId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>المدرسة *</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      data-testid="select-edit-user-school"
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر المدرسة" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(schools || []).map((school: any) => (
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

            {/* Buttons */}
            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={editUserMutation.isPending}
                data-testid="button-cancel-edit-user"
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                disabled={editUserMutation.isPending}
                data-testid="button-submit-edit-user"
              >
                {editUserMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                    جاري التحديث...
                  </>
                ) : (
                  "حفظ التغييرات"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};