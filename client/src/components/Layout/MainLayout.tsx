import { useAuth } from "@/contexts/AuthContext";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { Redirect } from "wouter";

interface MainLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
}

export const MainLayout = ({ children, title, description }: MainLayoutProps) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="loading-spinner">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  return (
    <div className="flex min-h-screen" data-testid="main-layout">
      <Sidebar />
      <main className="flex-1 overflow-x-hidden">
        <Header title={title} description={description} />
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
};
