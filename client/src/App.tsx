import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { RTLProvider } from "@/contexts/RTLContext";

// Import pages
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import StudentsPage from "@/pages/students";
import SchoolsPage from "@/pages/schools";
import TeachersPage from "@/pages/teachers";
import UsersPage from "@/pages/users";
import GroupsPage from "@/pages/groups";
import AttendancePage from "@/pages/attendance";
import PaymentsPage from "@/pages/payments";
import ProgressPage from "@/pages/progress";
import ReportsPage from "@/pages/reports";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/" component={DashboardPage} />
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/students" component={StudentsPage} />
      <Route path="/schools" component={SchoolsPage} />
      <Route path="/teachers" component={TeachersPage} />
      <Route path="/users" component={UsersPage} />
      <Route path="/groups" component={GroupsPage} />
      <Route path="/attendance" component={AttendancePage} />
      <Route path="/payments" component={PaymentsPage} />
      <Route path="/progress" component={ProgressPage} />
      <Route path="/reports" component={ReportsPage} />
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RTLProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </AuthProvider>
      </RTLProvider>
    </QueryClientProvider>
  );
}

export default App;
