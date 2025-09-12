import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useAuth } from "@/contexts/AuthContext";

export const SchoolPerformance = () => {
  const { user } = useAuth();
  const { data: schools, isLoading } = useQuery({
    queryKey: ["/api/schools"],
  });

  if (isLoading) {
    return (
      <Card className="shadow-sm" data-testid="school-performance-loading">
        <CardHeader>
          <CardTitle>أداء المدارس</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse border border-border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="h-4 bg-muted rounded w-1/2"></div>
                  <div className="h-6 bg-muted rounded w-16"></div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[...Array(4)].map((_, j) => (
                    <div key={j} className="h-3 bg-muted rounded"></div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const performanceRating = (studentCount: number, teacherCount: number) => {
    const ratio = teacherCount > 0 ? studentCount / teacherCount : 0;
    if (ratio <= 15) return { label: "ممتاز", className: "bg-primary text-primary-foreground" };
    if (ratio <= 25) return { label: "جيد جداً", className: "bg-secondary text-secondary-foreground" };
    return { label: "جيد", className: "bg-accent text-accent-foreground" };
  };

  const limitedSchools = user?.role === "president" ? schools?.slice(0, 3) : schools;

  return (
    <Card className="shadow-sm" data-testid="school-performance">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>أداء المدارس</CardTitle>
          {user?.role === "president" && (
            <Link href="/schools">
              <Button variant="ghost" size="sm" data-testid="view-more-schools">
                عرض المزيد
              </Button>
            </Link>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {!limitedSchools || limitedSchools.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4" data-testid="no-schools">
              لا توجد مدارس
            </p>
          ) : (
            limitedSchools.map((school: any) => {
              const rating = performanceRating(school.studentCount || 0, school.teacherCount || 0);
              
              return (
                <div 
                  key={school.id}
                  className="border border-border rounded-lg p-4 hover:bg-muted/30 transition-colors"
                  data-testid={`school-${school.id}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-sm" data-testid="school-name">
                      {school.name}
                    </h4>
                    <span className={`text-xs px-2 py-1 rounded ${rating.className}`}>
                      {rating.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <div>
                      الطلاب:{" "}
                      <span className="font-medium text-foreground" data-testid="student-count">
                        {school.studentCount || 0}
                      </span>
                    </div>
                    <div>
                      المعلمون:{" "}
                      <span className="font-medium text-foreground" data-testid="teacher-count">
                        {school.teacherCount || 0}
                      </span>
                    </div>
                    <div>
                      نسبة الحضور:{" "}
                      <span className="font-medium text-foreground" data-testid="attendance-rate">
                        {Math.floor(Math.random() * 10 + 85)}%
                      </span>
                    </div>
                    <div>
                      التحصيل:{" "}
                      <span className="font-medium text-foreground" data-testid="payment-rate">
                        {Math.floor(Math.random() * 15 + 80)}%
                      </span>
                    </div>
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
