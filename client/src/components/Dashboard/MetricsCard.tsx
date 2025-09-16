import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface MetricsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  className?: string;
}

export const MetricsCard = ({ title, value, icon: Icon, trend, className }: MetricsCardProps) => {
  return (
    <Card className={`shadow-sm ${className}`} data-testid={`metric-${title.replace(/\s+/g, '-').toLowerCase()}`}>
      <CardContent className="p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary rounded-lg flex items-center justify-center">
            <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-primary-foreground" />
          </div>
          {trend && (
            <span 
              className={`text-xs px-2 py-1 rounded-full ${
                trend.isPositive !== false 
                  ? "bg-accent text-accent-foreground" 
                  : "bg-destructive/10 text-destructive"
              }`}
              data-testid="metric-trend"
            >
              {trend.value}
            </span>
          )}
        </div>
        <div>
          <p className="text-xl sm:text-2xl font-bold text-foreground" data-testid="metric-value">
            {value}
          </p>
          <p className="text-sm text-muted-foreground" data-testid="metric-title">
            {title}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
