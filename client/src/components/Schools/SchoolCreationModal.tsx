import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { insertSchoolSchema, type InsertSchool } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
import { Textarea } from "@/components/ui/textarea";

interface SchoolCreationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const formSchema = insertSchoolSchema.extend({
  directorId: insertSchoolSchema.shape.directorId.optional(),
});

export const SchoolCreationModal = ({
  open,
  onOpenChange,
  onSuccess,
}: SchoolCreationModalProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InsertSchool>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      address: "",
      phone: "",
      directorId: "none",
    },
  });

  // Fetch available directors (users with director role but no school assigned)
  const { data: directors } = useQuery({
    queryKey: ["/api/users", { role: "director", unassigned: true }],
    enabled: open,
  });

  const createSchoolMutation = useMutation({
    mutationFn: async (data: InsertSchool) => {
      // Remove directorId if "none" is selected (no director assigned)
      const payload = { ...data };
      if (!payload.directorId || payload.directorId === "none") {
        delete payload.directorId;
      }
      const response = await apiRequest("POST", "/api/schools", payload);
      return response.json();
    },
    onSuccess: () => {
      // Invalidate all schools queries regardless of search parameters
      queryClient.invalidateQueries({ queryKey: ["/api/schools"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "تم إنشاء المدرسة بنجاح",
        description: "تم إضافة المدرسة الجديدة إلى النظام",
      });
      form.reset();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "فشل في إنشاء المدرسة",
        description: error.message || "حدث خطأ أثناء إنشاء المدرسة",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertSchool) => {
    createSchoolMutation.mutate(data);
  };

  const resetForm = () => {
    form.reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={resetForm}>
      <DialogContent className="sm:max-w-[500px]" data-testid="school-creation-modal">
        <DialogHeader>
          <DialogTitle className="text-right">إضافة مدرسة جديدة</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-right">اسم المدرسة *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="مدرسة النور القرآنية"
                      {...field}
                      data-testid="school-name-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-right">الوصف</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="وصف المدرسة ونشاطاتها..."
                      className="min-h-[80px]"
                      {...field}
                      data-testid="school-description-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-right">العنوان</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="شارع الجامعة، الحي الإسلامي"
                      {...field}
                      data-testid="school-address-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-right">رقم الهاتف</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="+213 555 123 456"
                      {...field}
                      data-testid="school-phone-input"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="directorId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-right">المدير</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value || "none"}>
                    <FormControl>
                      <SelectTrigger data-testid="school-director-select">
                        <SelectValue placeholder="اختر مدير المدرسة" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">بدون مدير (سيتم التعيين لاحقاً)</SelectItem>
                      {Array.isArray(directors) && directors.map((director: any) => (
                        <SelectItem key={director.id} value={director.id}>
                          {director.name} (@{director.username})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={resetForm}
                data-testid="cancel-school-creation"
              >
                إلغاء
              </Button>
              <Button 
                type="submit" 
                disabled={createSchoolMutation.isPending}
                data-testid="submit-school-creation"
              >
                {createSchoolMutation.isPending ? "جارٍ الحفظ..." : "إنشاء المدرسة"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};