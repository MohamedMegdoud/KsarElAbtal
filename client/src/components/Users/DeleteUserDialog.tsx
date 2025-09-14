import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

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
import { Loader2 } from "lucide-react";

interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  role: "president" | "director" | "teacher" | "student";
}

interface DeleteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export const DeleteUserDialog = ({ open, onOpenChange, user }: DeleteUserDialogProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const deleteUserMutation = useMutation({
    mutationFn: () => 
      apiRequest("DELETE", `/api/users/${user.id}`),
    onSuccess: () => {
      toast({
        title: "تم حذف المستخدم بنجاح",
        description: `تم حذف حساب ${user.name} نهائياً`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "خطأ في حذف المستخدم",
        description: error?.message || "حدث خطأ أثناء حذف المستخدم",
        variant: "destructive",
      });
    },
  });

  const handleDelete = async () => {
    try {
      await deleteUserMutation.mutateAsync();
    } catch (error) {
      // Error handling is done in the mutation
    }
  };

  const roleLabels = {
    president: "رئيس الجمعية",
    director: "مدير المدرسة",
    teacher: "معلم",
    student: "طالب",
  } as const;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent data-testid="dialog-delete-user">
        <AlertDialogHeader>
          <AlertDialogTitle>تأكيد حذف المستخدم</AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <div>
              هل أنت متأكد من أنك تريد حذف حساب المستخدم التالي؟
            </div>
            <div className="bg-muted p-3 rounded-lg">
              <div className="font-medium">{user.name}</div>
              <div className="text-sm text-muted-foreground">
                اسم المستخدم: {user.username}
              </div>
              <div className="text-sm text-muted-foreground">
                البريد الإلكتروني: {user.email}
              </div>
              <div className="text-sm text-muted-foreground">
                الدور: {roleLabels[user.role]}
              </div>
            </div>
            <div className="text-destructive font-medium">
              ⚠️ هذا الإجراء لا يمكن التراجع عنه
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel 
            disabled={deleteUserMutation.isPending}
            data-testid="button-cancel-delete-user"
          >
            إلغاء
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={deleteUserMutation.isPending}
            className="bg-destructive hover:bg-destructive/90"
            data-testid="button-confirm-delete-user"
          >
            {deleteUserMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                جاري الحذف...
              </>
            ) : (
              "حذف المستخدم"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};