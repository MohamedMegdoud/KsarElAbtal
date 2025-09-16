import { useState } from "react";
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
import { CreditCard, Save, X, Receipt } from "lucide-react";

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string;
  schoolId: string;
}

interface School {
  id: string;
  name: string;
  monthlyFee: number;
  quarterlyFee: number;
}

const paymentSchema = z.object({
  studentId: z.string().min(1, "يرجى اختيار الطالب"),
  amount: z.number().min(1, "المبلغ يجب أن يكون أكبر من 0"),
  method: z.enum(["cash", "transfer", "check"]),
  subscriptionType: z.enum(["monthly", "quarterly"]),
  date: z.string().min(1, "يرجى اختيار التاريخ"),
  notes: z.string().optional(),
});

type PaymentForm = z.infer<typeof paymentSchema>;

export const PaymentForm = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedSchool, setSelectedSchool] = useState<string>("all");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const form = useForm<PaymentForm>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      method: "cash",
      subscriptionType: "monthly",
      amount: 0,
      notes: "",
    },
  });

  // Get schools - Teachers also need schools for fee calculation
  const { data: schools } = useQuery<School[]>({
    queryKey: ["/api/schools"],
    enabled: user?.role === "president" || user?.role === "director" || user?.role === "teacher",
  });

  // Get students based on selected school
  const { data: students } = useQuery<Student[]>({
    queryKey: ["/api/students", { schoolId: selectedSchool === "all" ? undefined : selectedSchool }],
  });

  // Auto-calculate amount when student or subscription type changes
  const handleStudentChange = (studentId: string) => {
    const student = Array.isArray(students) && students.find(s => s.id === studentId);
    setSelectedStudent(student || null);
    
    if (student && schools) {
      const school = schools.find(s => s.id === student.schoolId);
      if (school) {
        const subscriptionType = form.getValues("subscriptionType");
        const amount = subscriptionType === "monthly" ? school.monthlyFee : school.quarterlyFee;
        form.setValue("amount", amount);
      }
    }
  };

  const handleSubscriptionTypeChange = (type: "monthly" | "quarterly") => {
    form.setValue("subscriptionType", type);
    
    if (selectedStudent && schools) {
      const school = schools.find(s => s.id === selectedStudent.schoolId);
      if (school) {
        const amount = type === "monthly" ? school.monthlyFee : school.quarterlyFee;
        form.setValue("amount", amount);
      }
    }
  };

  const createPaymentMutation = useMutation({
    mutationFn: async (data: PaymentForm) => {
      return apiRequest("/api/payments", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: (response) => {
      toast({
        title: "تم إنشاء الدفعة بنجاح",
        description: `رقم الإيصال: ${response.receiptNumber}`,
      });
      form.reset({
        date: new Date().toISOString().split('T')[0],
        method: "cash",
        subscriptionType: "monthly",
        amount: 0,
        notes: "",
      });
      setSelectedStudent(null);
      setSelectedSchool("all");
      queryClient.invalidateQueries({ queryKey: ["/api/payments"] });
    },
    onError: (error) => {
      toast({
        title: "حدث خطأ",
        description: "فشل في إنشاء الدفعة. يرجى المحاولة مرة أخرى.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: PaymentForm) => {
    createPaymentMutation.mutate(data);
  };

  const handleClear = () => {
    form.reset({
      date: new Date().toISOString().split('T')[0],
      method: "cash",
      subscriptionType: "monthly",
      amount: 0,
      notes: "",
    });
    setSelectedStudent(null);
    setSelectedSchool("all");
  };

  const canAddPayments = user?.role === "president" || user?.role === "director" || user?.role === "teacher";

  if (!canAddPayments) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">
            هذه الصفحة متاحة للإدارة والأساتذة فقط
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
            <CreditCard className="h-5 w-5" />
            إضافة دفعة جديدة
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* School Selection (for presidents and directors) */}
                {(user?.role === "president" || user?.role === "director") && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">المدرسة</label>
                    <Select 
                      value={selectedSchool} 
                      onValueChange={setSelectedSchool}
                    >
                      <SelectTrigger data-testid="select-school">
                        <SelectValue placeholder="اختر المدرسة" />
                      </SelectTrigger>
                      <SelectContent>
                        {user?.role === "president" && (
                          <SelectItem value="all">جميع المدارس</SelectItem>
                        )}
                        {Array.isArray(schools) && schools.map((school) => (
                          <SelectItem key={school.id} value={school.id}>
                            {school.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Student Selection */}
                <FormField
                  control={form.control}
                  name="studentId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>الطالب</FormLabel>
                      <Select 
                        onValueChange={(value) => {
                          field.onChange(value);
                          handleStudentChange(value);
                        }} 
                        value={field.value}
                        disabled={!students || students.length === 0}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-student">
                            <SelectValue placeholder="اختر الطالب" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="max-h-[300px]">
                          {Array.isArray(students) && students.map((student) => (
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

                {/* Subscription Type */}
                <FormField
                  control={form.control}
                  name="subscriptionType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>نوع الاشتراك</FormLabel>
                      <Select 
                        onValueChange={(value) => {
                          field.onChange(value);
                          handleSubscriptionTypeChange(value as "monthly" | "quarterly");
                        }} 
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-subscription">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="monthly">شهري</SelectItem>
                          <SelectItem value="quarterly">فصلي (3 أشهر)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Amount */}
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المبلغ (دج)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step={0.01}
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-amount"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Payment Method */}
                <FormField
                  control={form.control}
                  name="method"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>طريقة الدفع</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-method">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="cash">نقدي</SelectItem>
                          <SelectItem value="transfer">تحويل بنكي</SelectItem>
                          <SelectItem value="check">شيك</SelectItem>
                        </SelectContent>
                      </Select>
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
                      <FormLabel>تاريخ الدفع</FormLabel>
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
                        placeholder="أضف ملاحظات حول الدفعة..."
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
                  disabled={createPaymentMutation.isPending}
                  data-testid="button-save-payment"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {createPaymentMutation.isPending ? "جارٍ الحفظ..." : "حفظ الدفعة"}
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

              {/* Student & Fee Info */}
              {selectedStudent && schools && (
                <div className="mt-4 p-4 bg-muted rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p><strong>الطالب:</strong> {selectedStudent.firstName} {selectedStudent.lastName}</p>
                      <p><strong>رقم الطالب:</strong> {selectedStudent.studentId}</p>
                    </div>
                    <div>
                      {(() => {
                        const school = schools.find(s => s.id === selectedStudent.schoolId);
                        return school ? (
                          <>
                            <p><strong>الرسوم الشهرية:</strong> {school.monthlyFee.toLocaleString()} دج</p>
                            <p><strong>الرسوم الفصلية:</strong> {school.quarterlyFee.toLocaleString()} دج</p>
                          </>
                        ) : null;
                      })()}
                    </div>
                  </div>
                </div>
              )}
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
};