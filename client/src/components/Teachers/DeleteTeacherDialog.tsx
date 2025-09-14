import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DeleteTeacherDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teacherId: string | null;
  teacherName: string;
  onSuccess?: () => void;
}

export const DeleteTeacherDialog = ({
  open,
  onOpenChange,
  teacherId,
  teacherName,
  onSuccess,
}: DeleteTeacherDialogProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const deleteTeacherMutation = useMutation({
    mutationFn: async () => {
      if (!teacherId) throw new Error("معرف المعلم غير صالح");
      const response = await apiRequest("DELETE", `/api/teachers/${teacherId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teachers"] });
      toast({
        title: "تم حذف المعلم بنجاح",
        description: `تم حذف المعلم ${teacherName} من النظام`,
      });
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast({
        title: "خطأ في حذف المعلم",
        description: error.message || "حدث خطأ أثناء حذف المعلم",
        variant: "destructive",
      });
    },
  });

  const handleDelete = () => {
    deleteTeacherMutation.mutate();
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent data-testid="dialog-delete-teacher">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-right">تأكيد حذف المعلم</AlertDialogTitle>
          <AlertDialogDescription className="text-right">
            هل أنت متأكد من رغبتك في حذف المعلم <strong>{teacherName}</strong>؟
            <br />
            لا يمكن التراجع عن هذا الإجراء.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex justify-start gap-2">
          <AlertDialogCancel data-testid="button-cancel">
            إلغاء
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={deleteTeacherMutation.isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            data-testid="button-confirm-delete"
          >
            {deleteTeacherMutation.isPending ? "جاري الحذف..." : "حذف"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};