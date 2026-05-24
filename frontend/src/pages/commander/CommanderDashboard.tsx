import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import api, { casesAPI } from '../../lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { 
  Users, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  TrendingUp,
  FileText,
  UserCheck
} from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/use-toast';
import { Checkbox } from '@/components/ui/checkbox';

interface Case {
  _id: string;
  caseNumber: string;
  crimeType: string;
  status: string;
  priority: string;
  createdAt: string;
  location?: {
    coordinates: [number, number];
  };
}

interface Officer {
  _id: string;
  fullName: string;
  badgeNumber: string;
  role: string;
}

interface WorkloadData {
  officer: Officer;
  activeCases: number;
  status: 'available' | 'moderate' | 'busy' | 'overloaded';
}

interface StationWorkload {
  totalOfficers: number;
  availableOfficers: number;
  busyOfficers: number;
  overloadedOfficers: number;
  totalActiveCases: number;
  avgCasesPerOfficer: string;
  officers: WorkloadData[];
  stationStatus: 'normal' | 'busy' | 'overwhelmed';
}

export default function CommanderDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [unassignedCases, setUnassignedCases] = useState<Case[]>([]);
  const [workload, setWorkload] = useState<StationWorkload | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [showAllOfficers, setShowAllOfficers] = useState(false);
  const [officerSearch, setOfficerSearch] = useState('');
  const [selectedOfficerIds, setSelectedOfficerIds] = useState<string[]>([]);
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load unassigned cases at this station
      const casesRes = await api.get('/cases', {
        params: {
          status: 'registered',
          limit: 50
        }
      });
      
      setUnassignedCases(casesRes.data.data || []);

      // Load station workload
      if (user?.stationId) {
        const workloadRes = await api.get(`/cases/station/${user.stationId}/workload`);
        setWorkload(workloadRes.data.data);
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSuggestions = async (caseItem: Case) => {
    try {
      setLoadingSuggestions(true);
      setSelectedCase(caseItem);
      setShowAllOfficers(false);
      setOfficerSearch('');
      setSelectedOfficerIds([]);

      const res = await api.get(`/cases/${caseItem._id}/assignment-suggestions`);
      setSuggestions(res.data.data.suggestions || []);
    } catch (error) {
      console.error('Error loading suggestions:', error);
      setSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const toggleOfficerSelection = (officerId: string) => {
    setSelectedOfficerIds((prev) =>
      prev.includes(officerId) ? prev.filter((id) => id !== officerId) : [...prev, officerId],
    );
  };

  const assignSelectedOfficers = async () => {
    if (!selectedCase || selectedOfficerIds.length === 0) return;

    const notRecommended = selectedOfficerIds.filter((id) => {
      const match = suggestions.find((s) => s.officer._id === id);
      return match?.recommendation === 'not_recommended';
    });

    if (notRecommended.length > 0) {
      const names = notRecommended
        .map((id) => suggestions.find((s) => s.officer._id === id)?.officer.fullName)
        .filter(Boolean)
        .join(', ');
      const ok = window.confirm(
        `${names} ${notRecommended.length === 1 ? 'is' : 'are'} not recommended (overloaded or low score). Assign anyway?`,
      );
      if (!ok) return;
    }

    setAssigning(true);
    const assignedCount = selectedOfficerIds.length;
    try {
      await casesAPI.assign(selectedCase._id, selectedOfficerIds);

      await loadDashboardData();
      setSelectedCase(null);
      setSuggestions([]);
      setSelectedOfficerIds([]);

      toast({
        title: 'Case assigned',
        description: `${assignedCount} officer(s) assigned. The case list has been updated.`,
        variant: 'success',
      });
    } catch (error: any) {
      console.error('Error assigning case:', error);
      toast({
        title: 'Assignment failed',
        description: error.response?.data?.message || 'Failed to assign case. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setAssigning(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-100 text-green-800';
      case 'moderate': return 'bg-yellow-100 text-yellow-800';
      case 'busy': return 'bg-orange-100 text-orange-800';
      case 'overloaded': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 dark:bg-red-950/30 dark:text-red-300';
      case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/30 dark:text-yellow-300';
      case 'low': return 'bg-blue-100 text-blue-800 dark:bg-blue-950/30 dark:text-blue-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  const getRecommendationIcon = (recommendation: string) => {
    switch (recommendation) {
      case 'highly_recommended': return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'recommended': return <UserCheck className="h-5 w-5 text-blue-600" />;
      case 'acceptable': return <Clock className="h-5 w-5 text-yellow-600" />;
      default: return <AlertCircle className="h-5 w-5 text-gray-600" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Commander Dashboard</h1>
        <p className="text-gray-600 mt-1">Manage case assignments and monitor station workload</p>
      </div>

      {/* Station Status Alert */}
      {workload && workload.stationStatus !== 'normal' && (
        <Alert variant={workload.stationStatus === 'overwhelmed' ? 'destructive' : 'default'}>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {workload.stationStatus === 'overwhelmed' 
              ? `Station is overwhelmed! ${workload.overloadedOfficers} officers are overloaded. Consider requesting support from admin.`
              : `Station is busy. ${workload.busyOfficers} officers are near capacity.`
            }
          </AlertDescription>
        </Alert>
      )}

      {/* Workload Summary Cards */}
      {workload && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Officers</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{workload.totalOfficers}</div>
              <p className="text-xs text-muted-foreground">
                {workload.availableOfficers} available
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Cases</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{workload.totalActiveCases}</div>
              <p className="text-xs text-muted-foreground">
                Avg: {workload.avgCasesPerOfficer} per officer
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Unassigned</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{unassignedCases.length}</div>
              <p className="text-xs text-muted-foreground">
                Awaiting assignment
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Station Status</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold capitalize">{workload.stationStatus}</div>
              <p className="text-xs text-muted-foreground">
                {workload.overloadedOfficers} overloaded
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Unassigned Cases */}
        <Card>
          <CardHeader>
            <CardTitle>Unassigned Cases</CardTitle>
            <CardDescription>
              Cases awaiting assignment at your station
            </CardDescription>
          </CardHeader>
          <CardContent>
            {unassignedCases.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <CheckCircle className="h-12 w-12 mx-auto mb-2 text-green-500" />
                <p>All cases assigned!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {unassignedCases.map((caseItem) => (
                  <div
                    key={caseItem._id}
                    className={`p-4 border rounded-lg cursor-pointer transition-all duration-300 hover:shadow-md ${
                      selectedCase?._id === caseItem._id
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20 shadow-lg shadow-blue-500/10'
                        : 'hover:border-gray-400 hover:-translate-y-0.5'
                    }`}
                    onClick={() => loadSuggestions(caseItem)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{caseItem.caseNumber}</span>
                          <Badge className={getPriorityColor(caseItem.priority)}>
                            {caseItem.priority}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">{caseItem.crimeType}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          Reported: {new Date(caseItem.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Button size="sm" variant="outline">
                        Assign
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Assignment Suggestions */}
        <Card>
          <CardHeader>
            <CardTitle>Assignment Suggestions</CardTitle>
            <CardDescription>
              {selectedCase 
                ? `Recommended officers for ${selectedCase.caseNumber}`
                : 'Select a case to see assignment suggestions'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedCase ? (
              <div className="text-center py-8 text-gray-500">
                <Users className="h-12 w-12 mx-auto mb-2" />
                <p>Click on a case to see suggestions</p>
              </div>
            ) : loadingSuggestions ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8">
                <Spinner size="lg" />
                <p className="text-sm text-muted-foreground">Analyzing officers...</p>
              </div>
            ) : suggestions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <AlertCircle className="h-12 w-12 mx-auto mb-2 text-yellow-500" />
                <p>No available officers found</p>
              </div>
            ) : (() => {
              const q = officerSearch.trim().toLowerCase();
              const filtered = q
                ? suggestions.filter(s =>
                    s.officer.fullName?.toLowerCase().includes(q) ||
                    s.officer.badgeNumber?.toLowerCase().includes(q)
                  )
                : suggestions;
              const visible = (showAllOfficers || q) ? filtered : filtered.slice(0, 5);
              const hiddenCount = filtered.length - visible.length;
              const allVisibleSelected =
                visible.length > 0 && visible.every((s) => selectedOfficerIds.includes(s.officer._id));

              return (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Select one or more officers and investigators, then assign together.
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={officerSearch}
                    onChange={(e) => setOfficerSearch(e.target.value)}
                    placeholder="Search officer by name or badge..."
                    className="flex-1 px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {!q && suggestions.length > 5 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowAllOfficers(v => !v)}
                    >
                      {showAllOfficers ? 'Show top 5' : `Show all (${suggestions.length})`}
                    </Button>
                  )}
                </div>
                {visible.length > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs"
                      onClick={() => {
                        if (allVisibleSelected) {
                          const visibleIds = new Set(visible.map((s) => s.officer._id));
                          setSelectedOfficerIds((prev) => prev.filter((id) => !visibleIds.has(id)));
                        } else {
                          const ids = visible.map((s) => s.officer._id);
                          setSelectedOfficerIds((prev) => [...new Set([...prev, ...ids])]);
                        }
                      }}
                    >
                      {allVisibleSelected ? 'Deselect visible' : 'Select all visible'}
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      {selectedOfficerIds.length} selected
                    </span>
                  </div>
                )}
                {visible.length === 0 && (
                  <div className="text-center py-6 text-sm text-gray-500">
                    No officers match “{officerSearch}”
                  </div>
                )}
                {visible.map((suggestion) => {
                  const isSelected = selectedOfficerIds.includes(suggestion.officer._id);
                  return (
                  <label
                    key={suggestion.officer._id}
                    className={`flex cursor-pointer items-start gap-3 p-4 border rounded-lg transition-all duration-200 ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/80 dark:bg-blue-950/20 shadow-md shadow-blue-500/10'
                        : 'hover:border-blue-500 hover:shadow-md hover:shadow-blue-500/10 hover:-translate-y-0.5'
                    }`}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleOfficerSelection(suggestion.officer._id)}
                      className="mt-1"
                    />
                    <div className="flex flex-1 items-start justify-between gap-2 min-w-0">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {getRecommendationIcon(suggestion.recommendation)}
                          <span className="font-semibold">{suggestion.officer.fullName}</span>
                          <Badge variant="outline">{suggestion.officer.badgeNumber}</Badge>
                          <Badge variant="secondary" className="capitalize">
                            {suggestion.officer.role}
                          </Badge>
                        </div>
                        <div className="mt-2 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-600">Score:</span>
                            <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                                style={{ width: `${(suggestion.score / 150) * 100}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium">{suggestion.score}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={getStatusColor(suggestion.activeCases >= 10 ? 'overloaded' : suggestion.activeCases >= 5 ? 'busy' : 'available')}>
                              {suggestion.activeCases} active cases
                            </Badge>
                          </div>
                          <div className="text-xs text-gray-600 mt-2">
                            {suggestion.reasons.map((reason: string, i: number) => (
                              <div key={i}>• {reason}</div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </label>
                );
                })}
                <div className="sticky bottom-0 flex flex-col gap-2 border-t bg-card pt-3">
                  <p className="text-xs text-muted-foreground text-center">
                    {selectedOfficerIds.length === 0
                      ? 'Select at least one officer or investigator'
                      : `${selectedOfficerIds.length} officer(s) ready to assign`}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      disabled={selectedOfficerIds.length === 0 || assigning}
                      onClick={() => setSelectedOfficerIds([])}
                    >
                      Clear
                    </Button>
                    <Button
                      type="button"
                      className="flex-1"
                      disabled={selectedOfficerIds.length === 0 || assigning}
                      onClick={assignSelectedOfficers}
                    >
                      {assigning ? (
                        <>
                          <Spinner size="sm" className="mr-2" />
                          Assigning...
                        </>
                      ) : (
                        `Assign selected (${selectedOfficerIds.length})`
                      )}
                    </Button>
                  </div>
                </div>
                {hiddenCount > 0 && !showAllOfficers && !q && (
                  <button
                    type="button"
                    onClick={() => setShowAllOfficers(true)}
                    className="w-full text-sm text-blue-600 hover:underline py-2"
                  >
                    Show {hiddenCount} more officer{hiddenCount === 1 ? '' : 's'}
                  </button>
                )}
              </div>
              );
            })()}
          </CardContent>
        </Card>
      </div>

      {/* Officer Workload Table */}
      {workload && workload.officers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Officer Workload</CardTitle>
            <CardDescription>Current case load for all officers at your station</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-4">Officer</th>
                    <th className="text-left py-2 px-4">Badge</th>
                    <th className="text-left py-2 px-4">Role</th>
                    <th className="text-center py-2 px-4">Active Cases</th>
                    <th className="text-center py-2 px-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {workload.officers.map((item) => (
                    <tr key={item.officer._id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4">{item.officer.fullName}</td>
                      <td className="py-3 px-4">{item.officer.badgeNumber}</td>
                      <td className="py-3 px-4 capitalize">{item.officer.role}</td>
                      <td className="py-3 px-4 text-center font-semibold">{item.activeCases}</td>
                      <td className="py-3 px-4 text-center">
                        <Badge className={getStatusColor(item.status)}>
                          {item.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
