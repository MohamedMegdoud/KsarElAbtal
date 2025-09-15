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

interface DeleteGroupDialogProps {
  group: GroupWithStats;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export const DeleteGroupDialog = ({
  group,
  open,
  onOpenChange,
  onSuccess,
}: DeleteGroupDialogProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const deleteGroupMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", `/api/groups/${group.id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      toast({
        title: "تم حذف المجموعة بنجاح",
        description: "تم حذف المجموعة من النظام",
      });
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast({
        title: "خطأ في حذف المجموعة",
        description: error.message || "حدث خطأ أثناء حذف المجموعة",
        variant: "destructive",
      });
    },
  });

  const handleDelete = () => {
    deleteGroupMutation.mutate();
  };

  const hasActiveStudents = group.studentCount > 0;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-right">
            حذف المجموعة
          </AlertDialogTitle>
          <AlertDialogDescription className="text-right">
            {hasActiveStudents ? (
              <>
                <p className="text-red-600 font-medium mb-2">
                  تحذير: هذه المجموعة تحتوي على {group.studentCount} طالب نشط
                </p>
                <p>
                  لا يمكن حذف المجموعة "{group.name}" لأنها تحتوي على طلاب نشطين. 
                  يجب إعادة توزيع الطلاب على مجموعات أخرى أولاً.
                </p>
              </>
            ) : (
              <>
                هل أنت متأكد من أنك تريد حذف المجموعة "{group.name}"؟
                <br />
                هذا الإجراء لا يمكن التراجع عنه.
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel>إلغاء</AlertDialogCancel>
          {!hasActiveStudents && (
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleteGroupMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-confirm-delete-group"
            >
              {deleteGroupMutation.isPending ? "جاري الحذف..." : "حذف"}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};