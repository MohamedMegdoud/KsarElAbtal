import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";

export const QuranProgress = () => {
  const { data: progressStats, isLoading } = useQuery({
    queryKey: ["/api/progress/stats"],
  });

  if (isLoading) {
    return (
      <Card className="shadow-sm" data-testid="quran-progress-loading">
        <CardHeader>
          <CardTitle>تقدم القرآن الكريم</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-center justify-between mb-2">
                  <div className="h-4 bg-muted rounded w-1/2"></div>
                  <div className="h-4 bg-muted rounded w-16"></div>
                </div>
                <div className="w-full bg-muted rounded-full h-2"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const activityStats = progressStats?.activityStats || [];
  const totalLogs = progressStats?.totalLogs || 0;

  // Calculate progress percentages
  const memorization = activityStats.find((s: any) => s._id === "memorization")?.count || 0;
  const revision = activityStats.find((s: any) => s._id === "revision")?.count || 0;
  const tajweed = activityStats.find((s: any) => s._id === "tajweed")?.count || 0;

  const memorizationPercent = totalLogs > 0 ? (memorization / totalLogs) * 100 : 0;
  const revisionPercent = totalLogs > 0 ? (revision / totalLogs) * 100 : 0;
  const tajweedPercent = totalLogs > 0 ? (tajweed / totalLogs) * 100 : 0;

  // Mock popular Surahs for display
  const popularSurahs = [
    { name: "سورة البقرة", students: Math.floor(memorization * 0.3) },
    { name: "سورة آل عمران", students: Math.floor(memorization * 0.2) },
    { name: "سورة النساء", students: Math.floor(memorization * 0.15) },
  ];

  return (
    <Card className="shadow-sm" data-testid="quran-progress">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>تقدم القرآن الكريم</CardTitle>
          <Link href="/progress">
            <Button variant="ghost" size="sm" data-testid="progress-details">
              التفاصيل
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Progress indicators for different levels */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">حفظ</span>
              <span className="text-sm text-muted-foreground" data-testid="memorization-count">
                {memorization} جلسة
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${memorizationPercent}%` }}
                data-testid="memorization-progress"
              ></div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">مراجعة</span>
              <span className="text-sm text-muted-foreground" data-testid="revision-count">
                {revision} جلسة
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-secondary h-2 rounded-full transition-all duration-300"
                style={{ width: `${revisionPercent}%` }}
                data-testid="revision-progress"
              ></div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">تجويد</span>
              <span className="text-sm text-muted-foreground" data-testid="tajweed-count">
                {tajweed} جلسة
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-accent h-2 rounded-full transition-all duration-300"
                style={{ width: `${tajweedPercent}%` }}
                data-testid="tajweed-progress"
              ></div>
            </div>
          </div>

          {/* Popular Surahs being memorized */}
          {popularSurahs.length > 0 && (
            <div className="pt-4 border-t border-border">
              <h4 className="font-medium mb-2">السور الأكثر حفظاً</h4>
              <div className="space-y-2 text-sm">
                {popularSurahs.map((surah, index) => (
                  <div key={index} className="flex justify-between" data-testid={`popular-surah-${index}`}>
                    <span>{surah.name}</span>
                    <span className="text-muted-foreground">{surah.students} طالب</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
