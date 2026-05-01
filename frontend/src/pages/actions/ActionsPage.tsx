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
  Filter,
  ArrowRight,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
    label: 'Critical',
    emoji: '🔴',
  },
  urgent: {
    borderColor: 'border-orange-500',
    bgColor: 'bg-orange-50 dark:bg-orange-950/20',
    textColor: 'text-orange-900 dark:text-orange-100',
    badgeVariant: 'warning' as const,
    pulseColor: 'bg-orange-500',
    label: 'Urgent',
    emoji: '⚠️',
  },
  normal: {
    borderColor: 'border-blue-500',
    bgColor: 'bg-blue-50 dark:bg-blue-950/20',
    textColor: 'text-blue-900 dark:text-blue-100',
    badgeVariant: 'default' as const,
    pulseColor: 'bg-blue-500',
    label: 'Normal',
    emoji: 'ℹ️',
  },
};

export default function ActionsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<PendingActionsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'critical' | 'urgent' | 'normal'>('all');

  useEffect(() => {
    loadPendingActions();
    
    // Refresh every 30 seconds on this page
    const interval = setInterval(loadPendingActions, 30 * 1000);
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

  const filteredActions = data?.items.filter((action) => {
    if (filter === 'all') return true;
    return action.priority === filter;
  }) || [];

  const criticalCount = data?.items.filter((a) => a.priority === 'critical').length || 0;
  const urgentCount = data?.items.filter((a) => a.priority === 'urgent').length || 0;
  const normalCount = data?.items.filter((a) => a.priority === 'normal').length || 0;

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertCircle className="h-16 w-16 text-destructive mb-4" />
        <h2 className="text-xl font-semibold mb-2">Failed to Load Actions</h2>
        <p className="text-muted-foreground mb-4">{error}</p>
        <Button onClick={loadPendingActions}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  if (!data || data.items.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Action Center</h1>
          <p className="text-muted-foreground mt-1">Your pending tasks and actions</p>
        </div>

        <Card>
          <CardContent className="py-20 text-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              <CheckCircle className="h-20 w-20 mx-auto text-success mb-4" />
              <h2 className="text-2xl font-bold mb-2">All Caught Up! 🎉</h2>
              <p className="text-muted-foreground">
                No pending actions at the moment. Great work!
              </p>
            </motion.div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Action Center</h1>
          <p className="text-muted-foreground mt-1">
            {data.totalActions} {data.totalActions === 1 ? 'action' : 'actions'} requiring your attention
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadPendingActions}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-red-200 dark:border-red-900 hover:border-red-300 dark:hover:border-red-800 hover:shadow-lg hover:shadow-red-500/10 transition-all duration-300 hover:-translate-y-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <span className="text-red-600 dark:text-red-400">🔴</span>
              Critical
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600 dark:text-red-400">
              {criticalCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Immediate attention required
            </p>
          </CardContent>
        </Card>

        <Card className="border-orange-200 dark:border-orange-900 hover:border-orange-300 dark:hover:border-orange-800 hover:shadow-lg hover:shadow-orange-500/10 transition-all duration-300 hover:-translate-y-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <span className="text-orange-600 dark:text-orange-400">⚠️</span>
              Urgent
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">
              {urgentCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Handle today
            </p>
          </CardContent>
        </Card>

        <Card className="border-blue-200 dark:border-blue-900 hover:border-blue-300 dark:hover:border-blue-800 hover:shadow-lg hover:shadow-blue-500/10 transition-all duration-300 hover:-translate-y-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <span className="text-blue-600 dark:text-blue-400">ℹ️</span>
              Normal
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {normalCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Handle when possible
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-4">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Tabs value={filter} onValueChange={(v) => setFilter(v as any)}>
          <TabsList>
            <TabsTrigger value="all">
              All ({data.totalActions})
            </TabsTrigger>
            <TabsTrigger value="critical">
              Critical ({criticalCount})
            </TabsTrigger>
            <TabsTrigger value="urgent">
              Urgent ({urgentCount})
            </TabsTrigger>
            <TabsTrigger value="normal">
              Normal ({normalCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Actions List */}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filteredActions.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">
                  No {filter !== 'all' ? filter : ''} actions found
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredActions.map((action, index) => {
              const Icon = iconMap[action.icon] || AlertCircle;
              const config = priorityConfig[action.priority];

              return (
                <motion.div
                  key={action.type}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card
                    className={cn(
                      'relative border-l-4 transition-all hover:shadow-lg cursor-pointer',
                      config.borderColor
                    )}
                    onClick={() => handleAction(action.actionUrl)}
                  >
                    {/* Pulse animation for critical items */}
                    {action.priority === 'critical' && (
                      <motion.div
                        className={cn(
                          'absolute -left-1 top-1/2 -translate-y-1/2 h-3 w-3 rounded-full',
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

                    <CardContent className="p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <div className={cn('p-2 rounded-lg', config.bgColor)}>
                              <Icon className={cn('h-5 w-5', config.textColor)} />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold text-lg">{action.title}</h3>
                                <Badge variant={config.badgeVariant} className="text-xs">
                                  {config.emoji} {config.label}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {action.description}
                              </p>
                            </div>
                          </div>
                        </div>
                        <Button
                          variant={
                            action.priority === 'critical'
                              ? 'destructive'
                              : action.priority === 'urgent'
                              ? 'default'
                              : 'outline'
                          }
                          className="shrink-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAction(action.actionUrl);
                          }}
                        >
                          {action.actionLabel}
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
