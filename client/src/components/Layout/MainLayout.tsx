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
    <div className="min-h-screen grid md:grid-cols-[16rem_1fr]" data-testid="main-layout">
      <Sidebar />
      <main className="overflow-x-hidden">
        <Header title={title} description={description} />
        <div className="p-4 sm:p-6">{children}</div>
      </main>
    </div>
  );
};
