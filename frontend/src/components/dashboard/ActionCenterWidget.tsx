import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Briefcase,
  Building2,
  CheckCircle,
  Clock,
  FileEdit,
  FileText,
  MessageCircle,
  RefreshCw,
  Send,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

interface PendingAction {
  type: string;
  priority: 'critical' | 'urgent' | 'normal';
  title: string;
  description: string;
  count: number;
  actionLabel: string;
  actionUrl: string;
  icon: string;
}

interface PendingActionsData {
  totalActions: number;
  items: PendingAction[];
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  AlertCircle,
  AlertTriangle,
  Bell,
  Briefcase,
  Building2,
  CheckCircle,
  Clock,
  FileEdit,
  FileText,
  MessageCircle,
  RefreshCw,
  Send,
  TrendingUp,
  Users,
  XCircle,
};

const priorityConfig = {
  critical: {
    borderColor: 'border-red-500',
    bgColor: 'bg-red-50 dark:bg-red-950/20',
    textColor: 'text-red-900 dark:text-red-100',
    badgeVariant: 'destructive' as const,
    pulseColor: 'bg-red-500',
  },
  urgent: {
    borderColor: 'border-orange-500',
    bgColor: 'bg-orange-50 dark:bg-orange-950/20',
    textColor: 'text-orange-900 dark:text-orange-100',
    badgeVariant: 'warning' as const,
    pulseColor: 'bg-orange-500',
  },
  normal: {
    borderColor: 'border-blue-500',
    bgColor: 'bg-blue-50 dark:bg-blue-950/20',
    textColor: 'text-blue-900 dark:text-blue-100',
    badgeVariant: 'default' as const,
    pulseColor: 'bg-blue-500',
  },
};

export default function ActionCenterWidget() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<PendingActionsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPendingActions();
    
    // Refresh every 2 minutes
    const interval = setInterval(loadPendingActions, 2 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const loadPendingActions = async () => {
    try {
      setError(null);
      const res = await api.get('/pending-actions');
      setData(res.data.data);
    } catch (err: any) {
      console.error('Error loading pending actions:', err);
      setError(err.response?.data?.message || 'Failed to load pending actions');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = (actionUrl: string) => {
    navigate(actionUrl);
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/50">
        <CardContent className="py-8 text-center">
          <AlertCircle className="h-12 w-12 mx-auto text-destructive mb-2" />
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={loadPendingActions}
          >
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data || data.items.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <CheckCircle className="h-12 w-12 mx-auto text-success mb-2" />
            <p className="text-sm font-medium">All caught up!</p>
            <p className="text-xs text-muted-foreground mt-1">
              No pending actions at the moment
            </p>
          </motion.div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <AlertCircle className="h-5 w-5 text-primary" />
            Action Required
          </CardTitle>
          <Badge variant="destructive" className="text-sm font-bold">
            {data.totalActions}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <AnimatePresence mode="popLayout">
          {data.items.map((action, index) => {
            const Icon = iconMap[action.icon] || AlertCircle;
            const config = priorityConfig[action.priority];

            return (
              <motion.div
                key={action.type}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: index * 0.05 }}
                className={cn(
                  'relative p-4 rounded-lg border-l-4 transition-all hover:shadow-md',
                  config.borderColor,
                  config.bgColor
                )}
              >
                {/* Pulse animation for critical items */}
                {action.priority === 'critical' && (
                  <motion.div
                    className={cn(
                      'absolute -left-1 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full',
                      config.pulseColor
                    )}
                    animate={{
                      scale: [1, 1.5, 1],
                      opacity: [1, 0.5, 1],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  />
                )}

                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className={cn('h-4 w-4 shrink-0', config.textColor)} />
                      <span className={cn('font-semibold text-sm', config.textColor)}>
                        {action.title}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      → {action.description}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={
                      action.priority === 'critical'
                        ? 'destructive'
                        : action.priority === 'urgent'
                        ? 'default'
                        : 'outline'
                    }
                    onClick={() => handleAction(action.actionUrl)}
                    className="shrink-0"
                  >
                    {action.actionLabel}
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Refresh button */}
        <div className="pt-2 flex justify-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={loadPendingActions}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Refresh
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
