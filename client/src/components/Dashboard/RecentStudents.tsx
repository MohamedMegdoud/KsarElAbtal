import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string;
  schoolId: {
    name: string;
  };
  createdAt: string;
}

export const RecentStudents = () => {
  const { data: activities, isLoading } = useQuery({
    queryKey: ["/api/dashboard/activities"],
    select: (data) => data?.filter((activity: any) => activity.type === "student_registration") || [],
  });

  if (isLoading) {
    return (
      <Card className="shadow-sm" data-testid="recent-students-loading">
        <CardHeader>
          <CardTitle>الطلاب الجدد</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-center gap-3 p-3">
                  <div className="w-10 h-10 bg-muted rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm" data-testid="recent-students">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>الطلاب الجدد</CardTitle>
          <Link href="/students">
            <Button variant="ghost" size="sm" data-testid="view-all-students">
              عرض الكل
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activities?.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4" data-testid="no-recent-students">
              لا توجد تسجيلات حديثة
            </p>
          ) : (
            activities?.slice(0, 5).map((activity: any) => {
              const student = activity.data;
              const initials = `${student.firstName[0]}${student.lastName[0]}`;
              const timeAgo = new Date(activity.date).toLocaleDateString("ar-DZ");
              
              return (
                <div 
                  key={student.id}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors"
                  data-testid={`recent-student-${student.id}`}
                >
                  <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center text-sm font-semibold">
                    {initials}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm" data-testid="student-name">
                      {student.firstName} {student.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground" data-testid="student-school">
                      {activity.subtitle}
                    </p>
                  </div>
                  <div className="text-left">
                    <p className="text-xs text-muted-foreground" data-testid="registration-date">
                      {timeAgo}
                    </p>
                    <span className="inline-block bg-accent text-accent-foreground px-2 py-1 rounded text-xs">
                      جديد
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
};
