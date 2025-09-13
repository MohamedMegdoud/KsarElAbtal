import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { SchoolCreationModal } from "./SchoolCreationModal";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Users, GraduationCap, MapPin, Phone } from "lucide-react";

export const SchoolsList = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [showCreationModal, setShowCreationModal] = useState(false);

  const { data: schools, isLoading } = useQuery({
    queryKey: ["/api/schools", { search }],
  });

  const canCreateSchool = user?.role === "president";

  if (isLoading) {
    return (
      <div className="space-y-4" data-testid="schools-loading">
        <Card>
          <CardHeader>
            <div className="animate-pulse">
              <div className="h-6 bg-muted rounded w-1/4 mb-2"></div>
              <div className="h-4 bg-muted rounded w-1/2"></div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-12 bg-muted rounded"></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="schools-list">
      <Card className="shadow-sm">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="text-xl font-semibold">المدارس القرآنية</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                إدارة وعرض المدارس المسجلة في النظام
              </p>
            </div>
            {canCreateSchool && (
              <Button 
                onClick={() => setShowCreationModal(true)}
                className="flex items-center gap-2"
                data-testid="create-school-button"
              >
                <Plus className="h-4 w-4" />
                إضافة مدرسة
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="البحث في المدارس..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pr-10"
                data-testid="schools-search"
              />
            </div>
          </div>

          {!schools || (Array.isArray(schools) && schools.length === 0) ? (
            <div className="text-center py-12" data-testid="no-schools">
              <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <GraduationCap className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">لا توجد مدارس مسجلة</h3>
              <p className="text-muted-foreground mb-6">
                {canCreateSchool 
                  ? "ابدأ بإضافة أول مدرسة قرآنية في النظام"
                  : "لم يتم تسجيل أي مدارس بعد"
                }
              </p>
              {canCreateSchool && (
                <Button onClick={() => setShowCreationModal(true)} data-testid="create-first-school">
                  <Plus className="h-4 w-4 ml-2" />
                  إضافة مدرسة
                </Button>
              )}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="text-right">المدرسة</TableHead>
                    <TableHead className="text-right">المدير</TableHead>
                    <TableHead className="text-right">الموقع</TableHead>
                    <TableHead className="text-right">الإحصائيات</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.isArray(schools) && schools.map((school: any) => (
                    <TableRow key={school.id || school._id} data-testid={`school-row-${school.id || school._id}`}>
                      <TableCell className="font-medium">
                        <div>
                          <div className="font-semibold text-foreground">{school.name}</div>
                          {school.description && (
                            <div className="text-sm text-muted-foreground mt-1">
                              {school.description}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div>
                            <div className="font-medium">
                              {school.directorId?.name || "غير محدد"}
                            </div>
                            {school.directorId?.username && (
                              <div className="text-sm text-muted-foreground">
                                @{school.directorId.username}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          {school.address || "غير محدد"}
                        </div>
                        {school.phone && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                            <Phone className="h-4 w-4" />
                            {school.phone}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-1 text-sm">
                            <Users className="h-4 w-4 text-blue-500" />
                            <span data-testid={`student-count-${school.id || school._id}`}>
                              {school.studentCount || 0} طالب
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-sm">
                            <GraduationCap className="h-4 w-4 text-green-500" />
                            <span data-testid={`teacher-count-${school.id || school._id}`}>
                              {school.teacherCount || 0} معلم
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          className="bg-primary text-primary-foreground" 
                          data-testid={`school-status-${school.id || school._id}`}
                        >
                          نشطة
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {showCreationModal && (
        <SchoolCreationModal
          open={showCreationModal}
          onOpenChange={setShowCreationModal}
          onSuccess={() => setShowCreationModal(false)}
        />
      )}
    </div>
  );
};