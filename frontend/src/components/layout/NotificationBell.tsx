import { useState, useEffect, useCallback } from 'react';
import { Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { getSocket } from '@/lib/socket';

interface PendingAction {
  type: string;
  priority: 'critical' | 'urgent' | 'normal';
  title: string;
  description: string;
  count: number;
  actionUrl: string;
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const [totalCount, setTotalCount] = useState(0);
  const [actions, setActions] = useState<PendingAction[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.get('/pending-actions');
      const data = res.data.data;
      setTotalCount(data.totalActions || 0);
      setActions(data.items || []);
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  }, []);

  useEffect(() => {
    loadNotifications();

    // Fallback refresh in case websocket is temporarily unavailable.
    const interval = setInterval(loadNotifications, 60 * 1000);

    const socket = getSocket();
    if (!socket) {
      return () => clearInterval(interval);
    }

    const handleRealtimeUpdate = () => {
      loadNotifications();
    };

    socket.on('connect', handleRealtimeUpdate);
    socket.on('case:updated', handleRealtimeUpdate);
    socket.on('alert:new', handleRealtimeUpdate);
    socket.on('alert:critical', handleRealtimeUpdate);
    socket.on('alert:escalated', handleRealtimeUpdate);
    socket.on('alert:escalation_occurred', handleRealtimeUpdate);

    return () => {
      clearInterval(interval);
      socket.off('connect', handleRealtimeUpdate);
      socket.off('case:updated', handleRealtimeUpdate);
      socket.off('alert:new', handleRealtimeUpdate);
      socket.off('alert:critical', handleRealtimeUpdate);
      socket.off('alert:escalated', handleRealtimeUpdate);
      socket.off('alert:escalation_occurred', handleRealtimeUpdate);
    };
  }, [loadNotifications]);

  const handleActionClick = (actionUrl: string) => {
    setIsOpen(false);
    navigate(actionUrl);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'text-red-600 dark:text-red-400';
      case 'urgent':
        return 'text-orange-600 dark:text-orange-400';
      default:
        return 'text-blue-600 dark:text-blue-400';
    }
  };

  const getPriorityBg = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-50 dark:bg-red-950/20 hover:bg-red-100 dark:hover:bg-red-950/30 hover:shadow-md hover:shadow-red-500/10 transition-all duration-300';
      case 'urgent':
        return 'bg-orange-50 dark:bg-orange-950/20 hover:bg-orange-100 dark:hover:bg-orange-950/30 hover:shadow-md hover:shadow-orange-500/10 transition-all duration-300';
      default:
        return 'bg-blue-50 dark:bg-blue-950/20 hover:bg-blue-100 dark:hover:bg-blue-950/30 hover:shadow-md hover:shadow-blue-500/10 transition-all duration-300';
    }
  };

  // Group by priority
  const criticalActions = actions.filter((a) => a.priority === 'critical');
  const urgentActions = actions.filter((a) => a.priority === 'urgent');
  const normalActions = actions.filter((a) => a.priority === 'normal');

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          <AnimatePresence>
            {totalCount > 0 && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute -top-1 -right-1"
              >
                <Badge
                  variant="destructive"
                  className="h-5 min-w-5 px-1 text-xs font-bold"
                >
                  {totalCount > 99 ? '99+' : totalCount}
                </Badge>
              </motion.div>
            )}
          </AnimatePresence>
          {totalCount > 0 && (
            <motion.span
              className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-red-500"
              animate={{
                scale: [1, 1.2, 1],
                opacity: [1, 0.5, 1],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          {totalCount > 0 && (
            <Badge variant="secondary" className="text-xs">
              {totalCount} pending
            </Badge>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {totalCount === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No notifications</p>
          </div>
        ) : (
          <ScrollArea className="h-[400px]">
            {/* Critical Actions */}
            {criticalActions.length > 0 && (
              <>
                <div className="px-2 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
                  🔴 CRITICAL ({criticalActions.length})
                </div>
                {criticalActions.map((action, index) => (
                  <DropdownMenuItem
                    key={`critical-${index}`}
                    className={cn('cursor-pointer p-3', getPriorityBg(action.priority))}
                    onClick={() => handleActionClick(action.actionUrl)}
                  >
                    <div className="flex-1">
                      <p className={cn('text-sm font-medium', getPriorityColor(action.priority))}>
                        {action.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {action.description}
                      </p>
                    </div>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
              </>
            )}

            {/* Urgent Actions */}
            {urgentActions.length > 0 && (
              <>
                <div className="px-2 py-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400">
                  ⚠️ URGENT ({urgentActions.length})
                </div>
                {urgentActions.map((action, index) => (
                  <DropdownMenuItem
                    key={`urgent-${index}`}
                    className={cn('cursor-pointer p-3', getPriorityBg(action.priority))}
                    onClick={() => handleActionClick(action.actionUrl)}
                  >
                    <div className="flex-1">
                      <p className={cn('text-sm font-medium', getPriorityColor(action.priority))}>
                        {action.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {action.description}
                      </p>
                    </div>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
              </>
            )}

            {/* Normal Actions */}
            {normalActions.length > 0 && (
              <>
                <div className="px-2 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  ℹ️ INFO ({normalActions.length})
                </div>
                {normalActions.map((action, index) => (
                  <DropdownMenuItem
                    key={`normal-${index}`}
                    className={cn('cursor-pointer p-3', getPriorityBg(action.priority))}
                    onClick={() => handleActionClick(action.actionUrl)}
                  >
                    <div className="flex-1">
                      <p className={cn('text-sm font-medium', getPriorityColor(action.priority))}>
                        {action.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {action.description}
                      </p>
                    </div>
                  </DropdownMenuItem>
                ))}
              </>
            )}
          </ScrollArea>
        )}

        {totalCount > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="cursor-pointer justify-center text-primary"
              onClick={() => {
                setIsOpen(false);
                navigate('/dashboard');
              }}
            >
              View All Actions
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
