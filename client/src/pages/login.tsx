import { useAuth } from "@/hooks/useAuth";
import { Redirect } from "wouter";
import { LoginForm } from "@/components/Auth/LoginForm";

export default function LoginPage() {
  const { user, isLoading } = useAuth();

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="auth-loading">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Redirect to dashboard if already logged in
  if (user) {
    return <Redirect to="/dashboard" />;
  }

  return <LoginForm />;
}
