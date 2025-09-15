import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import {
  Home,
  School,
  Users,
  GraduationCap,
  UsersRound,
  BookOpen,
  ClipboardList,
  CreditCard,
  BarChart3,
  Star,
  UserCog,
} from "lucide-react";

const navigation = [
  {
    name: "لوحة التحكم",
    href: "/dashboard",
    icon: Home,
    roles: ["president", "director", "teacher", "student"],
  },
  {
    name: "المدارس",
    href: "/schools",
    icon: School,
    roles: ["president", "director"],
  },
  {
    name: "الطلاب",
    href: "/students",
    icon: Users,
    roles: ["president", "director", "teacher"],
  },
  {
    name: "المعلمون",
    href: "/teachers",
    icon: GraduationCap,
    roles: ["president", "director"],
  },
  {
    name: "إدارة المستخدمين",
    href: "/users",
    icon: UserCog,
    roles: ["president", "director"],
  },
  {
    name: "المجموعات",
    href: "/groups",
    icon: UsersRound,
    roles: ["president", "director", "teacher"],
  },
  {
    name: "تقدم القرآن",
    href: "/progress",
    icon: BookOpen,
    roles: ["president", "director", "teacher", "student"],
  },
  {
    name: "الحضور",
    href: "/attendance",
    icon: ClipboardList,
    roles: ["president", "director", "teacher"],
  },
  {
    name: "المدفوعات",
    href: "/payments",
    icon: CreditCard,
    roles: ["president", "director", "teacher"],
  },
  {
    name: "التقارير",
    href: "/reports",
    icon: BarChart3,
    roles: ["president", "director", "teacher"],
  },
];

const roleLabels = {
  president: "رئيس الجمعية",
  director: "مدير المدرسة", 
  teacher: "معلم",
  student: "طالب",
};

export const Sidebar = () => {
  const { user } = useAuth();
  const [location] = useLocation();

  if (!user) return null;

  const userInitials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const filteredNavigation = navigation.filter((item) =>
    item.roles.includes(user.role)
  );

  return (
    <aside className="w-64 bg-card border-l border-border shadow-sm" data-testid="sidebar">
      <div className="p-6">
        {/* Logo and Organization Name */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center text-primary-foreground">
            <Star className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-sm">علماء المسلمين الجزائريين</h1>
            <p className="text-xs text-muted-foreground">قصر الأبطال</p>
          </div>
        </div>

        {/* User Profile */}
        <div className="bg-muted rounded-lg p-4 mb-6">
          <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-semibold mb-2">
            {userInitials}
          </div>
          <div>
            <p className="font-semibold text-sm" data-testid="user-name">
              {user.name}
            </p>
            <p className="text-xs text-muted-foreground" data-testid="user-role">
              {roleLabels[user.role]}
            </p>
            <span className="inline-block bg-primary text-primary-foreground px-2 py-1 rounded-md text-xs mt-1">
              {user.role === "president" ? "مدير عام" : roleLabels[user.role]}
            </span>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-2" data-testid="navigation-menu">
          {filteredNavigation.map((item) => {
            const isActive = location === item.href;
            const Icon = item.icon;
            
            return (
              <Link key={item.name} href={item.href}>
                <a
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted text-muted-foreground hover:text-foreground"
                  )}
                  data-testid={`nav-${item.href.slice(1)}`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.name}</span>
                </a>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
};
