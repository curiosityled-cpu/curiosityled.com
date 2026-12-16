import React, { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Search,
  Filter,
  Plus,
  Loader2,
  Eye,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
  List,
  LayoutGrid,
  Users,
  ClipboardList,
  Sparkles
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/components/useAuth";
import { withAuthProtection } from "@/components/hoc/withAuthProtection";
import { toast } from "sonner";
import { format } from "date-fns";
import { motion } from "framer-motion";

import RequestSubmissionForm from "../components/requests/RequestSubmissionForm";
import RequestDetailPanel from "../components/requests/RequestDetailPanel";
import RequestKanbanBoard from "../components/requests/RequestKanbanBoard";
import ProgramAdminPerformance from "../components/requests/ProgramAdminPerformance";
import RequestAgentChat from "../components/requests/RequestAgentChat";
import PublicRequestLinkGenerator from "../components/requests/PublicRequestLinkGenerator";
import RequestStatistics from "../components/requests/RequestStatistics";
import AssigneeKanban from "../components/requests/AssigneeKanban";
import AdvancedFilters from "../components/requests/AdvancedFilters";
import ProgramAdminCard from "../components/program-admin/ProgramAdminCard";
import RequestAssignmentPanel from "../components/program-admin/RequestAssignmentPanel";
import AIAssignmentRecommender from "../components/program-admin/AIAssignmentRecommender";

import { useActiveClientId } from "@/components/contexts/ClientContext";

function RequestDashboard() {
  const { user, isHRAdmin, isProgramManager, isAnyAdmin, isPlatformAdmin } = useAuth();
  const activeClientId = useActiveClientId();
  
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [viewMode, setViewMode] = useState('table'); // 'table', 'kanban', or 'assignee'
  const [programAdmins, setProgramAdmins] = useState([]);
  const [showAgent, setShowAgent] = useState(false);
  const [showPublicLinkGenerator, setShowPublicLinkGenerator] = useState(false);
  const [refreshStats, setRefreshStats] = useState(0);
  const [activeSubtab, setActiveSubtab] = useState('requests'); // 'requests' or 'admins'
  const [showAIRecommender, setShowAIRecommender] = useState(false);
  const [adminSearchTerm, setAdminSearchTerm] = useState("");
  
  const [filters, setFilters] = useState({
    status: 'all',
    priority: 'all',
    request_type: 'all',
    assigned_to: 'all',
    approval_status: 'all',
    has_risks: 'all'
  });

  useEffect(() => {
    loadRequests();
    loadProgramAdmins();
  }, []);

  const loadRequests = async () => {
    setLoading(true);
    try {
      // Load legacy DevelopmentRequest records
      const legacyRequests = await base44.entities.DevelopmentRequest.list('-created_date');
      
      // Load new form-based requests (CustomFormSubmissions where form_type='request')
      const requestForms = await base44.entities.CustomForm.filter({ form_type: 'request' });
      const formIds = requestForms.map(f => f.id);
      
      let formBasedRequests = [];
      if (formIds.length > 0) {
        const submissions = await base44.entities.CustomFormSubmission.filter({
          form_id: { $in: formIds }
        }, '-created_date');
        
        // Transform submissions to request format
        formBasedRequests = submissions.map(sub => ({
          id: sub.id,
          title: sub.responses.title || 'Form-based Request',
          description: sub.responses.description || '',
          request_type: sub.responses.request_type || 'general',
          priority: sub.responses.priority || 'medium',
          status: sub.status === 'approved' ? 'approved' : sub.status === 'rejected' ? 'cancelled' : 'new',
          requested_by_email: sub.submitter_email,
          assigned_to_email: sub.responses.assigned_to_email,
          created_date: sub.created_date,
          updated_date: sub.updated_date,
          is_form_based: true,
          form_submission_id: sub.id,
          approval_status: sub.status
        }));
      }
      
      // Merge both sources
      const allRequests = [...legacyRequests, ...formBasedRequests];
      setRequests(allRequests || []);
      setRefreshStats(prev => prev + 1);
    } catch (error) {
      console.error('Error loading requests:', error);
      toast.error('Failed to load requests');
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const loadProgramAdmins = async () => {
    try {
      const response = await base44.functions.invoke('listAllUsers');
      if (response.data?.success) {
        const admins = response.data.users.filter(u => 
          u.app_role === 'Admin Level 1' && u.hr_admin_email === user.email
        );
        
        // Enrich with workload data — three reads for all admins, not three per admin
        const adminEmails = admins.map(a => a.email).filter(Boolean);
        const [allClasses, allCoachingSessions, allGoals] = adminEmails.length > 0
          ? await Promise.all([
              base44.entities.Class.filter({
                facilitator_emails: { $in: adminEmails },
                status: { $in: ['scheduled', 'in_progress'] }
              }, undefined, 5000),
              base44.entities.CoachingSession.filter({
                coach_email: { $in: adminEmails },
                status: 'scheduled'
              }, undefined, 5000),
              base44.entities.Goal.filter({
                created_by: { $in: adminEmails },
                status: 'active'
              }, undefined, 5000)
            ])
          : [[], [], []];

        const countBy = (rows, keyOf) => {
          const counts = new Map();
          for (const row of rows) {
            for (const key of keyOf(row)) {
              if (!key) continue;
              counts.set(key, (counts.get(key) || 0) + 1);
            }
          }
          return counts;
        };
        const classCounts = countBy(allClasses, c => c.facilitator_emails || []);
        const coachingCounts = countBy(allCoachingSessions, c => [c.coach_email]);
        const goalCounts = countBy(allGoals, g => [g.created_by]);

        const enrichedAdmins = admins.map((admin) => {
          const assignedRequests = requests.filter(r => r.assigned_to_email === admin.email);
          const isOpen = r => !['completed', 'cancelled'].includes(r.status);

          return {
            ...admin,
            workload: {
              active_requests: assignedRequests.filter(isOpen).length,
              upcoming_classes: classCounts.get(admin.email) || 0,
              coaching_sessions: coachingCounts.get(admin.email) || 0,
              active_goals: goalCounts.get(admin.email) || 0,
              total_requests: assignedRequests.length,
              overdue_requests: assignedRequests.filter(r => 
                r.due_date && new Date(r.due_date) < new Date() && isOpen(r)
              ).length
            }
          };
        });
        
        setProgramAdmins(enrichedAdmins);
      }
    } catch (error) {
      console.error('Error loading program admins:', error);
      setProgramAdmins([]);
    }
  };

  const processedRequests = useMemo(() => {
    let filtered = requests;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(r =>
        r.title?.toLowerCase().includes(term) ||
        r.description?.toLowerCase().includes(term) ||
        r.requested_by_email?.toLowerCase().includes(term)
      );
    }

    if (filters.status !== 'all') {
      filtered = filtered.filter(r => r.status === filters.status);
    }

    if (filters.priority !== 'all') {
      filtered = filtered.filter(r => r.priority === filters.priority);
    }

    if (filters.request_type !== 'all') {
      filtered = filtered.filter(r => r.request_type === filters.request_type);
    }

    if (filters.assigned_to !== 'all') {
      if (filters.assigned_to === 'unassigned') {
        filtered = filtered.filter(r => !r.assigned_to_email);
      } else {
        filtered = filtered.filter(r => r.assigned_to_email === filters.assigned_to);
      }
    }

    if (filters.approval_status !== 'all') {
      filtered = filtered.filter(r => r.approval_status === filters.approval_status);
    }

    if (filters.has_risks !== 'all') {
      if (filters.has_risks === 'yes') {
        filtered = filtered.filter(r => r.risk_flags?.some(flag => flag !== 'none'));
      } else if (filters.has_risks === 'no') {
        filtered = filtered.filter(r => !r.risk_flags?.some(flag => flag !== 'none'));
      }
    }

    return filtered;
  }, [requests, searchTerm, filters]);

  const statistics = useMemo(() => {
    const now = new Date();
    const threeDaysAgo = new Date(now - 3 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now - 14 * 24 * 60 * 60 * 1000);

    return {
      total: requests.length,
      new: requests.filter(r => r.status === 'new').length,
      inProgress: requests.filter(r => r.status === 'in_progress').length,
      awaitingApproval: requests.filter(r => r.status === 'awaiting_approval').length,
      breachingSLA: requests.filter(r => 
        r.status === 'new' && 
        !r.first_response_at &&
        new Date(r.created_date) < threeDaysAgo
      ).length,
      stale: requests.filter(r => 
        ['assigned', 'in_progress'].includes(r.status) &&
        new Date(r.updated_date) < fourteenDaysAgo
      ).length
    };
  }, [requests]);

  const getStatusBadge = (status) => {
    const configs = {
      new: { color: 'bg-blue-100 text-blue-800', icon: AlertCircle },
      triaging: { color: 'bg-yellow-100 text-yellow-800', icon: Clock },
      waiting_on_requester: { color: 'bg-orange-100 text-orange-800', icon: Clock },
      assigned: { color: 'bg-purple-100 text-purple-800', icon: Clock },
      in_progress: { color: 'bg-indigo-100 text-indigo-800', icon: Clock },
      awaiting_approval: { color: 'bg-amber-100 text-amber-800', icon: Clock },
      approved: { color: 'bg-green-100 text-green-800', icon: CheckCircle2 },
      completed: { color: 'bg-green-100 text-green-800', icon: CheckCircle2 },
      cancelled: { color: 'bg-gray-100 text-gray-800', icon: XCircle }
    };
    
    const config = configs[status] || configs.new;
    const Icon = config.icon;
    
    return (
      <Badge className={config.color}>
        <Icon className="w-3 h-3 mr-1" />
        {status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
      </Badge>
    );
  };

  const getPriorityBadge = (priority) => {
    const colors = {
      low: 'bg-gray-100 text-gray-800',
      medium: 'bg-blue-100 text-blue-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800'
    };
    
    return (
      <Badge className={colors[priority] || colors.medium}>
        {priority.toUpperCase()}
      </Badge>
    );
  };

  const uniqueAssignees = useMemo(() => {
    const assignees = new Set();
    requests.forEach(r => {
      if (r.assigned_to_email) assignees.add(r.assigned_to_email);
    });
    return Array.from(assignees);
  }, [requests]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading requests...</p>
        </div>
      </div>
    );
  }

  const filteredAdmins = programAdmins.filter(admin =>
    admin.full_name?.toLowerCase().includes(adminSearchTerm.toLowerCase()) ||
    admin.email?.toLowerCase().includes(adminSearchTerm.toLowerCase()) ||
    admin.specializations?.some(s => s.toLowerCase().includes(adminSearchTerm.toLowerCase()))
  );

  const unassignedRequests = requests.filter(r => !r.assigned_to_email && r.status === 'new');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-start gap-2 mb-6">
            <Button
              onClick={() => setShowSubmitForm(true)}
              className="bg-blue-600 hover:bg-blue-700"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-1" />
              New
            </Button>
            {isHRAdmin && (
              <Button
                onClick={() => setShowPublicLinkGenerator(!showPublicLinkGenerator)}
                variant="outline"
                size="sm"
              >
                Public Link
              </Button>
            )}
            <div className="border-l h-6 mx-2" />
            <Button
              variant={viewMode === 'table' ? 'default' : 'outline'}
              onClick={() => setViewMode('table')}
              size="sm"
            >
              <List className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'kanban' ? 'default' : 'outline'}
              onClick={() => setViewMode('kanban')}
              size="sm"
            >
              <LayoutGrid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'assignee' ? 'default' : 'outline'}
              onClick={() => setViewMode('assignee')}
              size="sm"
            >
              <Users className="w-4 h-4" />
            </Button>
        </div>

        {/* Tabs for HR Admins: Requests + Program Admins */}
        {isHRAdmin ? (
          <Tabs value={activeSubtab} onValueChange={setActiveSubtab} className="mt-6">
            <TabsList>
              <TabsTrigger value="requests" className="gap-2">
                <List className="w-4 h-4" />
                Requests ({requests.length})
              </TabsTrigger>
              <TabsTrigger value="admins" className="gap-2">
                <Users className="w-4 h-4" />
                My Program Admins ({programAdmins.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="requests">
              {/* Statistics */}
              <RequestStatistics clientId={activeClientId} refreshTrigger={refreshStats} />
        
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mt-6">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{statistics.total}</p>
              <p className="text-xs text-gray-600">Total</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 text-center">
              <AlertCircle className="w-6 h-6 text-blue-600 mx-auto mb-2" />
              <p className="text-2xl font-bold">{statistics.new}</p>
              <p className="text-xs text-gray-600">New</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 text-center">
              <Clock className="w-6 h-6 text-indigo-600 mx-auto mb-2" />
              <p className="text-2xl font-bold">{statistics.inProgress}</p>
              <p className="text-xs text-gray-600">In Progress</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 text-center">
              <Clock className="w-6 h-6 text-amber-600 mx-auto mb-2" />
              <p className="text-2xl font-bold">{statistics.awaitingApproval}</p>
              <p className="text-xs text-gray-600">Awaiting Approval</p>
            </CardContent>
          </Card>

          <Card className="border-2 border-red-200">
            <CardContent className="p-4 text-center">
              <AlertCircle className="w-6 h-6 text-red-600 mx-auto mb-2" />
              <p className="text-2xl font-bold">{statistics.breachingSLA}</p>
              <p className="text-xs text-gray-600">SLA Breach (72h)</p>
            </CardContent>
          </Card>

          <Card className="border-2 border-orange-200">
            <CardContent className="p-4 text-center">
              <AlertCircle className="w-6 h-6 text-orange-600 mx-auto mb-2" />
              <p className="text-2xl font-bold">{statistics.stale}</p>
              <p className="text-xs text-gray-600">Stale (14d)</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="mt-6">
          <AdvancedFilters
            filters={filters}
            onFilterChange={(key, value) => setFilters({...filters, [key]: value})}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            programAdmins={programAdmins}
            onReset={() => {
              setFilters({
                status: 'all',
                priority: 'all',
                request_type: 'all',
                assigned_to: 'all',
                approval_status: 'all',
                has_risks: 'all'
              });
              setSearchTerm('');
            }}
          />
        </div>

        {/* Performance Metrics (for admins) */}
        {(isHRAdmin || isAnyAdmin) && programAdmins.length > 0 && (
          <div className="mt-6">
            <ProgramAdminPerformance requests={requests} programAdmins={programAdmins} />
          </div>
        )}

        {/* Requests Table, Kanban, or Assignee View */}
        {viewMode === 'assignee' ? (
          <div className="mt-6">
            <AssigneeKanban
              requests={processedRequests}
              programAdmins={programAdmins}
              onRequestClick={setSelectedRequestId}
              onAssigneeChange={async (requestId, newAssigneeEmail) => {
                try {
                  await base44.entities.DevelopmentRequest.update(requestId, {
                    assigned_to_email: newAssigneeEmail,
                    status: newAssigneeEmail ? 'assigned' : 'new'
                  });
                  await loadRequests();
                  toast.success('Request reassigned');
                } catch (error) {
                  toast.error('Failed to reassign');
                }
              }}
            />
          </div>
        ) : viewMode === 'kanban' ? (
          <div className="mt-6">
            <RequestKanbanBoard
              requests={processedRequests}
              onRequestClick={setSelectedRequestId}
              onUpdate={loadRequests}
            />
          </div>
        ) : (
          <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-lg">
              Requests ({processedRequests.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Requested By</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {processedRequests.map(request => {
                    const hasRisks = request.risk_flags?.some(flag => flag !== 'none');
                    const isStale = ['assigned', 'in_progress'].includes(request.status) &&
                      new Date(request.updated_date) < new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
                    const breachesSLA = request.status === 'new' && 
                      !request.first_response_at &&
                      new Date(request.created_date) < new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

                    return (
                      <TableRow key={request.id} className={`hover:bg-gray-50 ${breachesSLA ? 'bg-red-50' : isStale ? 'bg-orange-50' : ''}`}>
                        <TableCell className="font-medium">{request.title}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {request.request_type?.replace(/_/g, ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>{getStatusBadge(request.status)}</TableCell>
                        <TableCell>{getPriorityBadge(request.priority)}</TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {request.requested_by_email}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {request.assigned_to_email || (
                            <span className="text-gray-400 italic">Unassigned</span>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {format(new Date(request.created_date), 'MMM d, yyyy')}
                        </TableCell>
                        <TableCell>
                          {hasRisks && (
                            <Badge className="bg-red-100 text-red-800">
                              <AlertCircle className="w-3 h-3 mr-1" />
                              Risk
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSelectedRequestId(request.id)}
                            title="View Details"
                          >
                            <Eye className="w-4 h-4 text-blue-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {processedRequests.length === 0 && (
              <div className="text-center py-12">
                <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600">No requests match your filters</p>
              </div>
            )}
          </CardContent>
        </Card>
        )}
            </TabsContent>

            <TabsContent value="admins">
              {/* Admin Management View */}
              <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="p-4 text-center">
                      <Users className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold">{programAdmins.length}</p>
                      <p className="text-xs text-gray-600">Program Admins</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 text-center">
                      <ClipboardList className="w-6 h-6 text-purple-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold">
                        {programAdmins.reduce((sum, a) => sum + (a.workload?.active_requests || 0), 0)}
                      </p>
                      <p className="text-xs text-gray-600">Active Requests</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 text-center">
                      <Clock className="w-6 h-6 text-green-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold">
                        {programAdmins.reduce((sum, a) => sum + (a.workload?.upcoming_classes || 0), 0)}
                      </p>
                      <p className="text-xs text-gray-600">Upcoming Classes</p>
                    </CardContent>
                  </Card>

                  <Card className={programAdmins.some(a => (a.workload?.overdue_requests || 0) > 0) ? "border-2 border-red-200" : ""}>
                    <CardContent className="p-4 text-center">
                      <AlertCircle className={`w-6 h-6 mx-auto mb-2 ${
                        programAdmins.some(a => (a.workload?.overdue_requests || 0) > 0) ? 'text-red-600' : 'text-gray-400'
                      }`} />
                      <p className="text-2xl font-bold">
                        {programAdmins.reduce((sum, a) => sum + (a.workload?.overdue_requests || 0), 0)}
                      </p>
                      <p className="text-xs text-gray-600">Overdue</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Assignment Panel with AI */}
                {unassignedRequests.length > 0 && (
                  <Card className="border-2 border-purple-200 bg-purple-50">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <Sparkles className="w-5 h-5 text-purple-600 mt-0.5" />
                          <div>
                            <p className="font-medium text-purple-900">
                              {unassignedRequests.length} Unassigned Request{unassignedRequests.length !== 1 ? 's' : ''}
                            </p>
                            <p className="text-sm text-purple-700 mt-1">
                              Get AI-powered assignment recommendations based on expertise and workload
                            </p>
                          </div>
                        </div>
                        <Button
                          onClick={() => setShowAIRecommender(true)}
                          className="bg-purple-600 hover:bg-purple-700"
                        >
                          <Sparkles className="w-4 h-4 mr-2" />
                          Get AI Recommendations
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Program Admins List */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Program Admins ({filteredAdmins.length})</CardTitle>
                      <div className="relative w-64">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          placeholder="Search admins..."
                          value={adminSearchTerm}
                          onChange={(e) => setAdminSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 gap-4">
                      {filteredAdmins.map(admin => (
                        <ProgramAdminCard key={admin.id} admin={admin} />
                      ))}
                    </div>

                    {filteredAdmins.length === 0 && (
                      <div className="text-center py-12">
                        <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-600">
                          {adminSearchTerm ? 'No admins match your search' : 'No Program Admins assigned yet'}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Request Assignment Panel */}
                {unassignedRequests.length > 0 && (
                  <RequestAssignmentPanel
                    requests={unassignedRequests}
                    programAdmins={programAdmins}
                    onAssign={loadRequests}
                  />
                )}
              </div>
            </TabsContent>
          </Tabs>
        ) : (
          <>
            {/* Statistics for non-HR Admins */}
            <RequestStatistics clientId={activeClientId} refreshTrigger={refreshStats} />
            
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mt-6">
              <Card>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold">{statistics.total}</p>
                  <p className="text-xs text-gray-600">Total</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 text-center">
                  <AlertCircle className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{statistics.new}</p>
                  <p className="text-xs text-gray-600">New</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 text-center">
                  <Clock className="w-6 h-6 text-indigo-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{statistics.inProgress}</p>
                  <p className="text-xs text-gray-600">In Progress</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 text-center">
                  <Clock className="w-6 h-6 text-amber-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{statistics.awaitingApproval}</p>
                  <p className="text-xs text-gray-600">Awaiting Approval</p>
                </CardContent>
              </Card>

              <Card className="border-2 border-red-200">
                <CardContent className="p-4 text-center">
                  <AlertCircle className="w-6 h-6 text-red-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{statistics.breachingSLA}</p>
                  <p className="text-xs text-gray-600">SLA Breach (72h)</p>
                </CardContent>
              </Card>

              <Card className="border-2 border-orange-200">
                <CardContent className="p-4 text-center">
                  <AlertCircle className="w-6 h-6 text-orange-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{statistics.stale}</p>
                  <p className="text-xs text-gray-600">Stale (14d)</p>
                </CardContent>
              </Card>
            </div>

            {/* Filters */}
            <div className="mt-6">
              <AdvancedFilters
                filters={filters}
                onFilterChange={(key, value) => setFilters({...filters, [key]: value})}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                programAdmins={programAdmins}
                onReset={() => {
                  setFilters({
                    status: 'all',
                    priority: 'all',
                    request_type: 'all',
                    assigned_to: 'all',
                    approval_status: 'all',
                    has_risks: 'all'
                  });
                  setSearchTerm('');
                }}
              />
            </div>

            {/* Performance Metrics (for admins) */}
            {(isHRAdmin || isAnyAdmin) && programAdmins.length > 0 && (
              <div className="mt-6">
                <ProgramAdminPerformance requests={requests} programAdmins={programAdmins} />
              </div>
            )}

            {/* Requests Table, Kanban, or Assignee View */}
            {viewMode === 'assignee' ? (
              <div className="mt-6">
                <AssigneeKanban
                  requests={processedRequests}
                  programAdmins={programAdmins}
                  onRequestClick={setSelectedRequestId}
                  onAssigneeChange={async (requestId, newAssigneeEmail) => {
                    try {
                      await base44.entities.DevelopmentRequest.update(requestId, {
                        assigned_to_email: newAssigneeEmail,
                        status: newAssigneeEmail ? 'assigned' : 'new'
                      });
                      await loadRequests();
                      toast.success('Request reassigned');
                    } catch (error) {
                      toast.error('Failed to reassign');
                    }
                  }}
                />
              </div>
            ) : viewMode === 'kanban' ? (
              <div className="mt-6">
                <RequestKanbanBoard
                  requests={processedRequests}
                  onRequestClick={setSelectedRequestId}
                  onUpdate={loadRequests}
                />
              </div>
            ) : (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle className="text-lg">
                    Requests ({processedRequests.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Title</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Priority</TableHead>
                          <TableHead>Requested By</TableHead>
                          <TableHead>Assigned To</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead>Risk</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {processedRequests.map(request => {
                          const hasRisks = request.risk_flags?.some(flag => flag !== 'none');
                          const isStale = ['assigned', 'in_progress'].includes(request.status) &&
                            new Date(request.updated_date) < new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
                          const breachesSLA = request.status === 'new' && 
                            !request.first_response_at &&
                            new Date(request.created_date) < new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

                          return (
                            <TableRow key={request.id} className={`hover:bg-gray-50 ${breachesSLA ? 'bg-red-50' : isStale ? 'bg-orange-50' : ''}`}>
                              <TableCell className="font-medium">{request.title}</TableCell>
                              <TableCell>
                                <Badge variant="outline">
                                  {request.request_type?.replace(/_/g, ' ')}
                                </Badge>
                              </TableCell>
                              <TableCell>{getStatusBadge(request.status)}</TableCell>
                              <TableCell>{getPriorityBadge(request.priority)}</TableCell>
                              <TableCell className="text-sm text-gray-600">
                                {request.requested_by_email}
                              </TableCell>
                              <TableCell className="text-sm text-gray-600">
                                {request.assigned_to_email || (
                                  <span className="text-gray-400 italic">Unassigned</span>
                                )}
                              </TableCell>
                              <TableCell className="text-sm text-gray-600">
                                {format(new Date(request.created_date), 'MMM d, yyyy')}
                              </TableCell>
                              <TableCell>
                                {hasRisks && (
                                  <Badge className="bg-red-100 text-red-800">
                                    <AlertCircle className="w-3 h-3 mr-1" />
                                    Risk
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setSelectedRequestId(request.id)}
                                  title="View Details"
                                >
                                  <Eye className="w-4 h-4 text-blue-600" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  {processedRequests.length === 0 && (
                    <div className="text-center py-12">
                      <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-600">No requests match your filters</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </>
        )}

        {/* AI Recommender Modal */}
        {showAIRecommender && (
          <AIAssignmentRecommender
            requests={unassignedRequests}
            programAdmins={programAdmins}
            onClose={() => setShowAIRecommender(false)}
            onAssign={loadRequests}
          />
        )}

        {/* Submit Form Modal */}
        <Dialog open={showSubmitForm} onOpenChange={setShowSubmitForm}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Submit Development Request</DialogTitle>
          </DialogHeader>
          <RequestSubmissionForm
            onSuccess={() => {
              setShowSubmitForm(false);
              loadRequests();
            }}
            onCancel={() => setShowSubmitForm(false)}
          />
        </DialogContent>
      </Dialog>

        {/* Request Detail Panel */}
        {selectedRequestId && (
          <RequestDetailPanel
            requestId={selectedRequestId}
            onClose={() => setSelectedRequestId(null)}
            onUpdate={loadRequests}
          />
        )}

        {/* AI Request Agent */}
        <RequestAgentChat
          minimized={!showAgent}
          onMinimize={() => setShowAgent(!showAgent)}
        />

        {/* Public Link Generator Modal */}
        <Dialog open={showPublicLinkGenerator} onOpenChange={setShowPublicLinkGenerator}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Generate Public Submission Link</DialogTitle>
            </DialogHeader>
            <PublicRequestLinkGenerator clientId={activeClientId} isAdmin={isAnyAdmin || isPlatformAdmin} />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

export default withAuthProtection(RequestDashboard, {
  allowedRoles: ['Admin Level 1', 'Admin Level 2', 'Super Administrator', 'Partner Business Administrator', 'Platform Admin'],
  requireClientId: true
});