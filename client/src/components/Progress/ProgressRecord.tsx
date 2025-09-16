import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BookOpen, Calendar, Save, X } from "lucide-react";

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string;
}

interface Group {
  id: string;
  name: string;
  students: Student[];
}

interface Surah {
  id: string;
  name: string;
  surahNumber: number;
  totalVerses: number;
}

const progressLogSchema = z.object({
  studentId: z.string().min(1, "يرجى اختيار الطالب"),
  surahId: z.string().min(1, "يرجى اختيار السورة"),
  startVerse: z.number().min(1, "رقم الآية يجب أن يكون أكبر من 0"),
  endVerse: z.number().min(1, "رقم الآية يجب أن يكون أكبر من 0"),
  activityType: z.enum(["memorization", "revision", "tajweed", "other"]),
  notes: z.string().optional(),
  date: z.string().min(1, "يرجى اختيار التاريخ"),
});

type ProgressLogForm = z.infer<typeof progressLogSchema>;

export const ProgressRecord = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedGroup, setSelectedGroup] = useState<string>("");
  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);

  const form = useForm<ProgressLogForm>({
    resolver: zodResolver(progressLogSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      activityType: "memorization",
      startVerse: 1,
      endVerse: 1,
      notes: "",
    },
  });

  // Get teacher's groups
  const { data: groups, isLoading: groupsLoading } = useQuery<Group[]>({
    queryKey: ["/api/groups"],
  });

  // Get all surahs
  const { data: surahs } = useQuery<Surah[]>({
    queryKey: ["/api/surahs"],
  });

  // Find selected surah details
  useEffect(() => {
    const surahId = form.watch("surahId");
    if (surahId && surahs) {
      const surah = surahs.find(s => s.id === surahId);
      setSelectedSurah(surah || null);
      if (surah) {
        form.setValue("endVerse", Math.min(form.getValues("startVerse"), surah.totalVerses));
      }
    }
  }, [form.watch("surahId"), surahs]);

  // Update end verse when start verse changes
  useEffect(() => {
    const startVerse = form.watch("startVerse");
    const endVerse = form.watch("endVerse");
    if (selectedSurah && startVerse > endVerse) {
      form.setValue("endVerse", Math.min(startVerse, selectedSurah.totalVerses));
    }
  }, [form.watch("startVerse"), selectedSurah]);

  const createProgressMutation = useMutation({
    mutationFn: async (data: ProgressLogForm) => {
      return apiRequest("/api/progress", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: "تم التسجيل بنجاح",
        description: "تم تسجيل التقدم القرآني بنجاح",
      });
      form.reset({
        date: new Date().toISOString().split('T')[0],
        activityType: "memorization",
        startVerse: 1,
        endVerse: 1,
        notes: "",
      });
      setSelectedGroup("");
      queryClient.invalidateQueries({ queryKey: ["/api/progress"] });
    },
    onError: (error) => {
      toast({
        title: "حدث خطأ",
        description: "فشل في تسجيل التقدم. يرجى المحاولة مرة أخرى.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: ProgressLogForm) => {
    createProgressMutation.mutate(data);
  };

  const handleClear = () => {
    form.reset({
      date: new Date().toISOString().split('T')[0],
      activityType: "memorization",
      startVerse: 1,
      endVerse: 1,
      notes: "",
    });
    setSelectedGroup("");
  };

  // Get students from selected group
  const selectedGroupData = groups?.find(g => g.id === selectedGroup);
  const students = selectedGroupData?.students || [];

  if (user?.role !== "teacher") {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">
            هذه الصفحة متاحة للأساتذة فقط
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 rtl" dir="rtl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-right">
            <BookOpen className="h-5 w-5" />
            تسجيل التقدم القرآني
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Group Selection */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">المجموعة</label>
                  <Select 
                    value={selectedGroup} 
                    onValueChange={setSelectedGroup}
                    disabled={groupsLoading}
                  >
                    <SelectTrigger data-testid="select-group">
                      <SelectValue placeholder="اختر المجموعة" />
                    </SelectTrigger>
                    <SelectContent>
                      {groups?.map((group) => (
                        <SelectItem key={group.id} value={group.id}>
                          {group.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Student Selection */}
                <FormField
                  control={form.control}
                  name="studentId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>الطالب</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        value={field.value}
                        disabled={!selectedGroup}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-student">
                            <SelectValue placeholder="اختر الطالب" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {students.map((student) => (
                            <SelectItem key={student.id} value={student.id}>
                              {student.firstName} {student.lastName} ({student.studentId})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Surah Selection */}
                <FormField
                  control={form.control}
                  name="surahId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>السورة</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-surah">
                            <SelectValue placeholder="اختر السورة" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="max-h-[300px]">
                          {surahs?.map((surah) => (
                            <SelectItem key={surah.id} value={surah.id}>
                              {surah.surahNumber}. {surah.name} ({surah.totalVerses} آية)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Activity Type */}
                <FormField
                  control={form.control}
                  name="activityType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>نوع النشاط</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-activity">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="memorization">حفظ</SelectItem>
                          <SelectItem value="revision">مراجعة</SelectItem>
                          <SelectItem value="tajweed">تجويد</SelectItem>
                          <SelectItem value="other">أخرى</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Verse Range */}
                <FormField
                  control={form.control}
                  name="startVerse"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>من الآية</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          max={selectedSurah?.totalVerses || 286}
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          data-testid="input-start-verse"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="endVerse"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>إلى الآية</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={form.watch("startVerse") || 1}
                          max={selectedSurah?.totalVerses || 286}
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          data-testid="input-end-verse"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Date */}
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>التاريخ</FormLabel>
                      <FormControl>
                        <Input
                          type="date"
                          {...field}
                          data-testid="input-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Notes */}
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ملاحظات (اختيارية)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="أضف ملاحظات حول التقدم..."
                        className="min-h-[100px]"
                        {...field}
                        data-testid="textarea-notes"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4">
                <Button
                  type="submit"
                  disabled={createProgressMutation.isPending}
                  data-testid="button-save-progress"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {createProgressMutation.isPending ? "جارٍ الحفظ..." : "حفظ التقدم"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClear}
                  data-testid="button-clear-form"
                >
                  <X className="h-4 w-4 mr-2" />
                  مسح النموذج
                </Button>
              </div>

              {/* Surah Info */}
              {selectedSurah && (
                <div className="mt-4 p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    السورة المختارة: <strong>{selectedSurah.name}</strong> - 
                    العدد الكلي للآيات: <strong>{selectedSurah.totalVerses}</strong>
                  </p>
                </div>
              )}
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
};