import React, { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Users, Search, Download, UserPlus, Loader2, Shield,
  ChevronDown, ChevronUp, Upload, Plus, Edit, Trash2,
  Lock, Unlock, AlertTriangle, MoreVertical, Filter, X,
  Link2, Send, Pencil, MessageSquare, UserCog, Layers, Merge
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { filterAll } from "@/lib/listAll";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { useAuth } from "@/components/useAuth";
import { withAuthProtection } from "@/components/hoc/withAuthProtection";
import { toast } from "sonner";
import { format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import UserDetailPanel from "../components/command/UserDetailPanel";
import BulkUserUpload from "../components/users/BulkUserUpload";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import BulkRoleAssignment from "../components/roles/BulkRoleAssignment";
import AccountActionsMenu from "../components/users/AccountActionsMenu";
import BulkAccountActions from "../components/users/BulkAccountActions";
import ExpirationStatusBadge from "../components/users/ExpirationStatusBadge";
import EditUserModal from "../components/users/EditUserModal";
import InviteUserModal from "../components/users/InviteUserModal";
import BulkUserEditCSV from "../components/users/BulkUserEditCSV";
import MergeUsersDialog from "../components/users/MergeUsersDialog";
import CreateRoleModal from "../components/roles/CreateRoleModal";
import BulkRoleActions from "../components/roles/BulkRoleActions";
import PermissionDependencyViewer from "../components/roles/PermissionDependencyViewer";
import ProvisionUsersCard from "../components/provisioning/ProvisionUsersCard";
import MVPPageLayout from "@/components/mvp/MVPPageLayout";
import { useStaffRoster } from "@/hooks/useStaffRoster";
import StaffEditDialog from "@/components/users/StaffEditDialog";
import ICRosterCSVUpload from "@/components/users/ICRosterCSVUpload";
import RoleTargetingTab from "@/components/performance-mgmt/role-targeting/RoleTargetingTab";
import useAlignmentTaxonomies from "@/hooks/useAlignmentTaxonomies";
import { deriveAlignment, statusMeta, profileSummary } from "@/lib/roleAlignment";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ROLE_COLORS = [
  '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
  '#ec4899', '#6366f1', '#14b8a6', '#f97316', '#a855f7'
];

const FRIENDLY_ROLES = {
  'User Level 1': 'User',
  'User Level 2': 'Team Leader',
  'Analyst': 'Analyst',
  'Executive': 'Executive',
  'Admin Level 1': 'Program Admin',
  'Admin Level 2': 'HR Admin',
  'Super Administrator': 'Super Admin',
  'Partner Business Administrator': 'Partner Admin',
  'Platform Admin': 'Platform Admin',
};

const STATUS_CONFIG = {
  active: { label: 'Active', className: 'bg-green-50 text-green-700 border-green-200' },
  suspended: { label: 'Suspended', className: 'bg-orange-50 text-orange-700 border-orange-200' },
  locked: { label: 'Locked', className: 'bg-red-50 text-red-700 border-red-200' },
  pending_activation: { label: 'Pending', className: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
};

function StatCard({ label, value, sub, onClick, accent }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left bg-white rounded-xl border p-3 hover:shadow-md transition-all ${accent ? 'border-l-4' : 'border-gray-200'}`}
      style={accent ? { borderLeftColor: accent } : {}}
    >
      <p className="text-xl font-bold text-gray-900">{value}</p>
      <p className="text-xs font-medium text-gray-600 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </button>
  );
}

function UserManagement({ embedded = false }) {
  const { user: currentUser, isSuperAdmin, isPlatformAdmin, isPartnerBusinessAdmin, startImpersonation, isImpersonating, hasPermission } = useAuth();

  const PageWrapper = useMemo(
    () => embedded
      ? ({ children }) => <div className="space-y-4">{children}</div>
      : MVPPageLayout,
    [embedded]
  );

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectedUserEmail, setSelectedUserEmail] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: 'created_date', direction: 'desc' });
  const [impersonating, setImpersonating] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [showBulkEditCSV, setShowBulkEditCSV] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showMergeUsers, setShowMergeUsers] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [deletingUser, setDeletingUser] = useState(false);
  const [showAssignRoleModal, setShowAssignRoleModal] = useState(false);
  const [selectedUserForRole, setSelectedUserForRole] = useState(null);
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [originalEditingUser, setOriginalEditingUser] = useState(null);
  const [clients, setClients] = useState([]);
  const [customerAccounts, setCustomerAccounts] = useState([]);
  const [partners, setPartners] = useState([]);
  const [addonRoles, setAddonRoles] = useState([]);
  const [allCertifications, setAllCertifications] = useState([]);
  const [allExternalAssessments, setAllExternalAssessments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [roleSearchQuery, setRoleSearchQuery] = useState('');
  const [showCreateRoleModal, setShowCreateRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [roleFormData, setRoleFormData] = useState({ role_name: '', description: '', color: ROLE_COLORS[0], is_addon: false });
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [showBulkRoleAssignment, setShowBulkRoleAssignment] = useState(false);
  const [activeTab, setActiveTab] = useState('users');
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 50;

  // Non-user frontline staff (ICRoster) — roster records, never app accounts.
  const activeClientId = useActiveClientId();
  const clientId = activeClientId;
  const {
    roster: staffRoster,
    reload: reloadStaff,
    removeStaff,
    toggleField: toggleStaffField,
    copyWebLink: copyStaffLink,
  } = useStaffRoster(clientId);
  const [showStaffDialog, setShowStaffDialog] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [showStaffCsvUpload, setShowStaffCsvUpload] = useState(false);

  const [filters, setFilters] = useState({
    role: 'all', department: 'all', status: 'all', accountStatus: 'all',
    expirationStatus: 'all', client: 'all', partner: 'all', userType: 'all',
    certification: 'all', assessment: 'all'
  });

  const resetFilters = () => setFilters({
    role: 'all', department: 'all', status: 'all', accountStatus: 'all',
    expirationStatus: 'all', client: 'all', partner: 'all', userType: 'all',
    certification: 'all', assessment: 'all'
  });

  // Reloads whenever the organization changes, so the screen follows the switch.
  useEffect(() => { loadData(); }, [clientId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const response = await base44.functions.invoke('listAllUsers', { client_id: clientId });
      if (response.data?.success) setUsers(response.data.users.map((u) => ({
        ...u,
        // The platform owns full_name and does not accept edits to it, so the
        // name this app writes (display_name) is the one shown throughout here.
        full_name: u.display_name || u.data?.display_name || u.full_name,
      })));
      reloadStaff();

      const [clientsList, partnersList, addonRolesList, certsList, extAssessmentsList, accountsList] = await Promise.all([
        filterAll(base44.entities.Client, {}, { sort: '-created_date' }),
        filterAll(base44.entities.Partner, {}, { sort: '-created_date' }),
        base44.entities.CustomRole.filter({ is_addon: true, is_active: true }),
        base44.entities.Certification.filter({ status: 'verified' }),
        base44.entities.ExternalAssessmentResult.filter({ status: 'verified' }),
        filterAll(base44.entities.CustomerAccount, {}, { sort: '-created_date' })
      ]);
      setClients(clientsList || []);
      setCustomerAccounts(accountsList || []);
      setPartners(partnersList || []);
      setAddonRoles(addonRolesList || []);
      setAllCertifications(certsList || []);
      setAllExternalAssessments(extAssessmentsList || []);

      const [perms, customRoles] = await Promise.all([
        base44.entities.Permission.list(),
        filterAll(base44.entities.CustomRole, {}, { sort: '-created_date' })
      ]);
      setPermissions(perms || []);
      setRoles(customRoles || []);

      // Auto-seed roles if none exist yet
      if ((customRoles || []).length === 0) {
        try {
          await base44.functions.invoke('seedCustomRoleTemplates');
          const freshRoles = await base44.entities.CustomRole.list('-created_date');
          setRoles(freshRoles || []);
        } catch (seedErr) {
          console.warn('Could not auto-seed roles:', seedErr.message);
        }
      }
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleProxyAsUser = async (user) => {
    setImpersonating(true);
    try {
      const result = await startImpersonation(user.id);
      if (result.success) {
        toast.success(`Now viewing as ${user.full_name || user.email}`);
        setTimeout(() => { window.location.href = '/'; }, 1000);
      } else {
        toast.error(result.error || 'Failed to start impersonation');
      }
    } catch { toast.error('Failed to proxy as user'); }
    finally { setImpersonating(false); }
  };

  const handleEditUser = async (user) => {
    try {
      const response = await base44.functions.invoke('getUserById', { userId: user.id });
      if (response.data?.success) {
        const assignments = (response.data.assignments || []).map((a) => ({
          client_id: a.client_id,
          customer_account_id: a.customer_account_id,
          customer_name: a.customer_account_name || '',
          email: a.assignment_email || '',
        }));
        // Client memberships open as one row per client, each carrying the email
        // this person uses there, so the editor shows what is actually stored.
        const loaded = response.data.user || {};
        const clientEmails = loaded.data?.client_emails || {};
        const clientIds = loaded.client_ids?.length
          ? loaded.client_ids
          : (loaded.client_id ? [loaded.client_id] : []);
        const clientMemberships = clientIds.map((id) => ({
          client_id: id,
          email: clientEmails[id] || '',
        }));
        const u = {
          ...loaded,
          customer_assignments: assignments,
          client_memberships: clientMemberships,
          client_emails: clientEmails,
        };
        setEditingUser(u);
        setOriginalEditingUser({
          ...u,
          customer_assignments: assignments.map((a) => ({ ...a })),
          client_memberships: clientMemberships.map((r) => ({ ...r })),
          client_emails: { ...clientEmails },
        });
        setShowEditUserModal(true);
      }
      else toast.error(response.data?.error || 'User not found');
    } catch { toast.error('Failed to load user details'); }
  };

  const handleUpdateUser = async (userId, userData) => {
    try {
      // Separate privileged fields (routed to dedicated functions) from
      // regular editable fields (sent to updateUserById).
      const { full_name, email, created_date, updated_date, id,
              app_role, client_id, client_ids, customer_assignments, partner_id, custom_role_id,
              client_memberships, client_emails,
              ...editableData } = userData;

      const errors = [];

      // 1. Save non-privileged fields via updateUserById
      const response = await base44.functions.invoke('updateUserById', { userId, userData: editableData });
      if (!response.data?.success) {
        errors.push(response.data?.error || 'Failed to update profile fields');
      }

      // 1b. Confirm the role alignment when the title or profile changed. This is
      // the administrator's confirmation, so it is recorded separately from the
      // plain field save.
      const alignmentChanged =
        (editableData.current_role || '') !== (originalEditingUser?.current_role || '') ||
        (editableData.role_tier || '') !== (originalEditingUser?.role_tier || '') ||
        (editableData.role_track || '') !== (originalEditingUser?.role_track || '');
      // An administrator who opened this person and left a mapped profile in
      // place is confirming it: record that, so a title never sits at "suggested"
      // forever. A person with no profile at all still needs one chosen first.
      const confirmingExisting =
        !alignmentChanged &&
        !!editableData.role_tier &&
        originalEditingUser?.role_alignment_status !== 'confirmed';

      if (alignmentChanged || confirmingExisting) {
        try {
          const alignResp = await base44.functions.invoke('roleAlignmentCommand', {
            action: 'confirm',
            user_id: userId,
            client_id: originalEditingUser?.client_id,
            tier_id: editableData.role_tier || '',
            track_id: editableData.role_track || '',
          });
          if (alignResp.data?.error) errors.push(`Role alignment: ${alignResp.data.error}`);
        } catch (e) { errors.push(`Role alignment: ${e.message || 'failed'}`); }
      }

      // 2. Route app_role change through updateUserRole
      if (app_role && originalEditingUser?.app_role !== app_role) {
        try {
          const roleResp = await base44.functions.invoke('updateUserRole', { userId, newRole: app_role, oldRole: originalEditingUser?.app_role });
          if (!roleResp.data?.success) errors.push(`Role: ${roleResp.data?.error || 'failed'}`);
        } catch (e) { errors.push(`Role: ${e.message || 'failed'}`); }
      }

      // 3. Save the editable name and the client / customer memberships together.
      const assignmentKey = (list) => JSON.stringify((list || [])
        .map(a => [a.customer_account_id, a.client_id, (a.email || '').trim().toLowerCase()])
        .sort());
      const originalClientIds = originalEditingUser?.client_ids?.length
        ? originalEditingUser.client_ids
        : (originalEditingUser?.client_id ? [originalEditingUser.client_id] : []);
      const emailsChanged =
        JSON.stringify(client_emails || {}) !== JSON.stringify(originalEditingUser?.client_emails || {});
      const assignmentsChanged =
        (userData.full_name || '') !== (originalEditingUser?.full_name || '') ||
        emailsChanged ||
        JSON.stringify([...(userData.client_ids || [])].sort()) !== JSON.stringify([...originalClientIds].sort()) ||
        assignmentKey(userData.customer_assignments) !== assignmentKey(originalEditingUser?.customer_assignments);

      if (assignmentsChanged) {
        try {
          const assignResp = await base44.functions.invoke('userClientAssignments', {
            userId,
            full_name: userData.display_name || userData.full_name,
            client_ids: userData.client_ids || originalClientIds,
            client_emails: client_emails || {},
            customer_assignments: userData.customer_assignments || [],
          });
          if (!assignResp.data?.success) {
            errors.push(assignResp.data?.error || 'Failed to save client assignments');
          }
        } catch (e) { errors.push(`Client assignments: ${e.message || 'failed'}`); }
      }

      // 4. Route custom_role_id change through assignAddonRole
      if (custom_role_id !== undefined && originalEditingUser?.custom_role_id !== custom_role_id) {
        try {
          if (custom_role_id) {
            const addonResp = await base44.functions.invoke('assignAddonRole', { user_id: userId, custom_role_id });
            if (addonResp.data?.error) errors.push(`Addon role: ${addonResp.data.error}`);
          } else {
            const addonResp = await base44.functions.invoke('assignAddonRole', { user_id: userId, action: 'remove' });
            if (addonResp.data?.error) errors.push(`Addon role: ${addonResp.data.error}`);
          }
        } catch (e) { errors.push(`Addon role: ${e.message || 'failed'}`); }
      }

      // The list is refreshed whatever happened to the secondary steps, so what
      // did save is visible instead of the screen still showing the old values.
      await loadData();

      if (errors.length > 0) {
        toast.error(errors.join('; '));
      } else {
        toast.success('User updated successfully');
        setShowEditUserModal(false); setEditingUser(null); setOriginalEditingUser(null);
      }
    } catch { toast.error('Failed to update user'); }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    setDeletingUser(true);
    try {
      const response = await base44.functions.invoke('deleteUserById', { userId: userToDelete.id });
      if (response.data?.success) {
        toast.success(`${userToDelete.full_name || userToDelete.email} deleted`);
        setUserToDelete(null);
        await loadData();
      } else {
        toast.error(response.data?.error || 'Failed to delete user');
      }
    } catch (error) {
      toast.error(error?.response?.data?.error || 'Failed to delete user');
    } finally {
      setDeletingUser(false);
    }
  };

  const handleDeleteStaff = async (ic) => {
    if (!confirm(`Remove ${ic.name} from the staff roster?`)) return;
    try {
      await removeStaff(ic);
      toast.success('Staff removed');
    } catch { toast.error('Failed to remove staff'); }
  };

  const getOrganizationName = (user) => {
    if (user.app_role === 'Platform Admin') return 'Platform';
    if (user.client_id) return clients.find(c => c.id === user.client_id)?.name || 'Unknown';
    if (user.partner_id) return partners.find(p => p.id === user.partner_id)?.name || 'Unknown';
    return '—';
  };

  const staffRows = useMemo(() => staffRoster.map(ic => ({
    __type: 'staff',
    id: `ic_${ic.id}`,
    _ic: ic,
    full_name: ic.name,
    email: ic.email,
    app_role: 'Staff',
    account_status: ic.is_active === false ? 'suspended' : 'active',
    job_title: ic.job_title || '',
    current_role: ic.job_title || ic.team || '',
    client_id: ic.client_id,
    last_login: ic.last_check_in_at || null,
    created_date: ic.created_date,
  })), [staffRoster]);

  // Each person's role alignment is derived against their own tenant's taxonomy.
  const alignmentClientIds = useMemo(
    () => [...new Set(users.map(u => u.client_id).filter(Boolean))],
    [users]
  );
  const { taxonomyFor } = useAlignmentTaxonomies(alignmentClientIds);

  const processedUsers = useMemo(() => {
    let filtered = [...users, ...staffRows];
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(u =>
        u.full_name?.toLowerCase().includes(term) ||
        u.email?.toLowerCase().includes(term) ||
        u.current_role?.toLowerCase().includes(term) ||
        u.department?.toLowerCase().includes(term)
      );
    }
    if (filters.userType === 'user') filtered = filtered.filter(u => u.__type !== 'staff');
    if (filters.userType === 'staff') filtered = filtered.filter(u => u.__type === 'staff');
    if (filters.role !== 'all') filtered = filtered.filter(u => u.app_role === filters.role);
    if (filters.accountStatus !== 'all') filtered = filtered.filter(u => (u.account_status || 'active') === filters.accountStatus);
    if (filters.client !== 'all') filtered = filtered.filter(u => u.client_id === filters.client);
    if (filters.partner !== 'all') filtered = filtered.filter(u => u.partner_id === filters.partner || clients.find(c => c.id === u.client_id)?.partner_id === filters.partner);
    // Platform Admin accounts are never shown when a client or partner client is being viewed
    if (filters.client !== 'all' || filters.partner !== 'all') filtered = filtered.filter(u => u.app_role !== 'Platform Admin');
    if (filters.status === 'active') { const ago = new Date(Date.now() - 30 * 864e5); filtered = filtered.filter(u => u.__type === 'staff' || (u.updated_date && new Date(u.updated_date) > ago)); }
    if (filters.status === 'inactive') { const ago = new Date(Date.now() - 30 * 864e5); filtered = filtered.filter(u => u.__type !== 'staff' && u.updated_date && new Date(u.updated_date) <= ago); }

    return [...filtered].sort((a, b) => {
      let aV = a[sortConfig.key], bV = b[sortConfig.key];
      if (!aV) return 1; if (!bV) return -1;
      if (typeof aV === 'string') { aV = aV.toLowerCase(); bV = bV?.toLowerCase(); }
      return sortConfig.direction === 'asc' ? (aV > bV ? 1 : -1) : (aV < bV ? 1 : -1);
    });
  }, [users, staffRows, searchTerm, filters, sortConfig, clients, partners]);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * usersPerPage;
    return processedUsers.slice(start, start + usersPerPage);
  }, [processedUsers, currentPage]);

  const totalPages = Math.ceil(processedUsers.length / usersPerPage);

  const statistics = useMemo(() => {
    const active = users.filter(u => (u.account_status || 'active') === 'active').length;
    const pending = users.filter(u => u.account_status === 'pending_activation').length;
    const suspended = users.filter(u => u.account_status === 'suspended').length;
    const locked = users.filter(u => u.account_status === 'locked').length;
    return { total: users.length, active, pending, suspended, locked };
  }, [users]);

  const handleSort = (key) => setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }));

  const handleSelectAll = (checked) => setSelectedUsers(checked ? paginatedUsers.filter(u => u.__type !== 'staff').map(u => u.id) : []);
  const handleSelectUser = (userId, checked) => setSelectedUsers(prev => checked ? [...prev, userId] : prev.filter(id => id !== userId));

  const handleExportCSV = () => {
    const rows = processedUsers.map(u => ({
      'Name': u.full_name || '', 'Email': u.email, 'Status': u.account_status || 'active',
      'Organization': getOrganizationName(u), 'Role': FRIENDLY_ROLES[u.app_role] || u.app_role || '',
      'Job Title': u.current_role || '', 'Department': u.department || '',
    }));
    const headers = Object.keys(rows[0] || {});
    const csv = [headers.join(','), ...rows.map(r => headers.map(h => `"${(r[h] || '').toString().replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `users-${format(new Date(), 'yyyy-MM-dd')}.csv`; a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Exported successfully');
  };

  // Role management
  const groupedPermissions = permissions.reduce((acc, p) => { if (!acc[p.category]) acc[p.category] = []; acc[p.category].push(p); return acc; }, {});
  const filteredRoles = roles.filter(r => r.role_name.toLowerCase().includes(roleSearchQuery.toLowerCase()));

  const handleCreateRole = () => {
    setEditingRole(null);
    setRoleFormData({ role_name: '', description: '', color: ROLE_COLORS[Math.floor(Math.random() * ROLE_COLORS.length)], is_addon: false });
    setSelectedPermissions([]);
    setShowCreateRoleModal(true);
  };

  const handleEditRole = (role) => {
    setEditingRole(role);
    setRoleFormData({ role_name: role.role_name, description: role.description || '', color: role.color || ROLE_COLORS[0], is_addon: role.is_addon || false });
    setSelectedPermissions(role.permissions || []);
    setShowCreateRoleModal(true);
  };

  const handleSaveRole = async () => {
    if (!roleFormData.role_name.trim()) { toast.error('Role name is required'); return; }
    if (selectedPermissions.length === 0) { toast.error('Select at least one permission'); return; }
    try {
      const roleData = { ...roleFormData, role_key: roleFormData.role_name.toLowerCase().replace(/[^a-z0-9]/g, '_'), permissions: selectedPermissions, is_system_role: false, is_active: true };
      if (editingRole) await base44.entities.CustomRole.update(editingRole.id, roleData);
      else await base44.entities.CustomRole.create(roleData);
      toast.success(editingRole ? 'Role updated' : 'Role created');
      setShowCreateRoleModal(false);
      await loadData();
    } catch { toast.error('Failed to save role'); }
  };

  const handleDeleteRole = async (role) => {
    if (role.is_system_role) { toast.error('Cannot delete system roles'); return; }
    if (role.user_count > 0) { toast.error(`Cannot delete role with ${role.user_count} assigned users`); return; }
    if (!confirm(`Delete role "${role.role_name}"?`)) return;
    try { await base44.entities.CustomRole.delete(role.id); toast.success('Role deleted'); await loadData(); }
    catch { toast.error('Failed to delete role'); }
  };

  const handleSaveRoleAssignment = async (roleId) => {
    if (!selectedUserForRole) return;
    try {
      const response = await base44.functions.invoke('assignRoleToUser', { userId: selectedUserForRole.id, roleId });
      if (response.data?.success) { toast.success('Role assigned'); setShowAssignRoleModal(false); setSelectedUserForRole(null); await loadData(); }
      else toast.error(response.data?.error || 'Failed to assign role');
    } catch { toast.error('Failed to assign role'); }
  };

  const handleSelectRole = (roleId, checked) => setSelectedRoles(prev => checked ? [...prev, roles.find(r => r.id === roleId)] : prev.filter(r => r.id !== roleId));
  const handleSelectAllRoles = (checked) => setSelectedRoles(checked ? filteredRoles.filter(r => !r.is_system_role) : []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#0202ff] mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading users...</p>
        </div>
      </div>
    );
  }

  const activeFiltersCount = Object.entries(filters).filter(([, v]) => v !== 'all').length;

  return (
    <>
    <PageWrapper
      title="User Management"
      subtitle={`${statistics.total} users · ${staffRoster.length} staff`}
      action={
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <MoreVertical className="w-4 h-4 mr-2" /> More
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExportCSV}>
                <Download className="w-4 h-4 mr-2" /> Export CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowBulkEditCSV(true)}>
                <Edit className="w-4 h-4 mr-2" /> Bulk Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowBulkUpload(true)}>
                <Upload className="w-4 h-4 mr-2" /> Upload CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowMergeUsers(true)}>
                <Merge className="w-4 h-4 mr-2" /> Merge Users
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button size="sm" variant="outline" onClick={() => { setEditingStaff(null); setShowStaffDialog(true); }}>
            <UserCog className="w-4 h-4 mr-2" /> Add Staff
          </Button>
          <Button size="sm" onClick={() => setShowInviteModal(true)} style={{ backgroundColor: '#0202ff' }} className="hover:opacity-90">
            <UserPlus className="w-4 h-4 mr-2" /> Invite User
          </Button>
        </div>
      }
    >
      {/* Provision Users card */}
      {(isSuperAdmin || isPlatformAdmin || isPartnerBusinessAdmin) && (
        <ProvisionUsersCard currentUser={currentUser} onProvisioned={loadData} />
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit overflow-x-auto">
        {[
          { id: 'users', label: 'Users', icon: Users },
          { id: 'roles', label: 'User Roles & Permissions', icon: Shield },
          { id: 'role_profiles', label: 'Role Profiles', icon: Layers },
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 text-xs font-medium py-2 px-3 rounded-lg transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

        {activeTab === 'role_profiles' && <RoleTargetingTab user={currentUser} />}

        {activeTab === 'users' && (
          <div className="space-y-4">
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard label="Total Users" value={statistics.total} onClick={resetFilters} accent="#0202ff" />
              <StatCard label="Active" value={statistics.active} onClick={() => setFilters({ ...filters, accountStatus: 'active' })} accent="#10b981" />
              <StatCard label="Pending Activation" value={statistics.pending} onClick={() => setFilters({ ...filters, accountStatus: 'pending_activation' })} accent="#f59e0b" />
              <StatCard label="Suspended / Locked" value={statistics.suspended + statistics.locked} onClick={() => setFilters({ ...filters, accountStatus: 'suspended' })} accent="#ef4444" />
            </div>

            {/* Search + Filter bar — compact toolbar */}
            <div className="bg-white rounded-xl border border-gray-200 p-3 space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search by name, email, title, department..."
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                    className="pl-9 h-9"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className={activeFiltersCount > 0 ? 'border-[#0202ff] text-[#0202ff]' : ''}
                >
                  <Filter className="w-4 h-4 mr-1.5" />
                  Filters {activeFiltersCount > 0 && <span className="ml-1 bg-[#0202ff] text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">{activeFiltersCount}</span>}
                </Button>
                {activeFiltersCount > 0 && (
                  <Button variant="ghost" size="sm" onClick={resetFilters}>
                    <X className="w-4 h-4 mr-1" /> Clear
                  </Button>
                )}
              </div>

              {/* Quick chips */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'All people', key: 'userType', value: 'all' },
                  { label: 'Users', key: 'userType', value: 'user' },
                  { label: 'Staff', key: 'userType', value: 'staff' },
                  { label: 'Active', key: 'accountStatus', value: 'active' },
                  { label: 'Pending', key: 'accountStatus', value: 'pending_activation' },
                  { label: 'Suspended', key: 'accountStatus', value: 'suspended' },
                  { label: 'Locked', key: 'accountStatus', value: 'locked' },
                ].map(chip => (
                  <button
                    key={chip.label}
                    onClick={() => setFilters({ ...filters, [chip.key]: chip.value })}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all border ${filters[chip.key] === chip.value ? 'border-[#0202ff] bg-[#0202ff]/5 text-[#0202ff]' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {/* Advanced filters */}
              {showFilters && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                  <Select value={filters.client} onValueChange={(v) => setFilters({ ...filters, client: v })}>
                    <SelectTrigger className="h-8 text-xs w-36"><SelectValue placeholder="All Clients" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Clients</SelectItem>
                      {clients.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={filters.role} onValueChange={(v) => setFilters({ ...filters, role: v })}>
                    <SelectTrigger className="h-8 text-xs w-36"><SelectValue placeholder="All Roles" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      <SelectItem value="Staff">Staff</SelectItem>
                      {Object.entries(FRIENDLY_ROLES).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={filters.partner} onValueChange={(v) => setFilters({ ...filters, partner: v })}>
                    <SelectTrigger className="h-8 text-xs w-36"><SelectValue placeholder="All Partners" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Partners</SelectItem>
                      {partners.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {/* Bulk actions */}
            {selectedUsers.length > 1 && (
              <BulkAccountActions
                selectedUserIds={selectedUsers}
                users={users}
                onSuccess={loadData}
                onClearSelection={() => setSelectedUsers([])}
              />
            )}

            {/* Users Table */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={selectedUsers.length > 0 && selectedUsers.length === paginatedUsers.filter(u => u.__type !== 'staff').length}
                    onCheckedChange={handleSelectAll}
                  />
                  <span className="text-sm font-medium text-gray-700">
                    {selectedUsers.length > 0 ? `${selectedUsers.length} selected` : `${processedUsers.length} users`}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="w-10 px-4 py-2.5"></th>
                      {[
                        { label: 'Name', key: 'full_name' },
                        { label: 'Email', key: 'email' },
                        { label: 'Organization / Title', key: 'client_id' },
                        { label: 'Role', key: 'app_role' },
                        { label: 'Status', key: 'account_status' },
                        { label: 'Last Login', key: 'last_login' },
                      ].map(col => (
                        <th
                          key={col.key}
                          className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer hover:text-gray-900 whitespace-nowrap"
                          onClick={() => handleSort(col.key)}
                        >
                          <span className="flex items-center gap-1">
                            {col.label}
                            {sortConfig.key === col.key && (sortConfig.direction === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                          </span>
                        </th>
                      ))}
                      <th className="px-4 py-2.5 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {paginatedUsers.map(user => {
                      if (user.__type === 'staff') {
                        const ic = user._ic;
                        return (
                          <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-2.5"></td>
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                                  <span className="text-xs font-bold text-amber-700">{(user.full_name || '?')[0].toUpperCase()}</span>
                                </div>
                                <div>
                                  <p className="font-medium text-gray-900">{user.full_name}</p>
                                  <p className="text-xs text-gray-400">Non-user staff</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-gray-500 text-xs">{user.email}</td>
                            <td className="px-4 py-2.5">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-xs text-gray-700">{ic.job_title || ic.team || '—'}</span>
                                <span className="text-xs text-gray-400">
                                  {[ic.department, ic.team, ic.industry].filter(Boolean).join(' · ') ||
                                    (ic.manager_email ? `mgr: ${ic.manager_email}` : '—')}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-2.5">
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#0202ff]/10 text-[#0202ff]">Staff</span>
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="flex flex-col gap-1">
                                {ic.teams_conversation_id ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5">
                                    <MessageSquare className="w-3 h-3" /> Teams
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-medium text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">Web link</span>
                                )}
                                {!ic.is_active && (
                                  <span className="text-[10px] font-medium text-gray-500 bg-gray-100 border border-gray-200 rounded-full px-2 py-0.5">Inactive</span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-xs text-gray-400">
                              {ic.last_check_in_at ? format(new Date(ic.last_check_in_at), 'MMM d, yyyy') : 'Never'}
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-0.5">
                                <button onClick={() => copyStaffLink(ic)} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500" title="Copy web check-in link">
                                  <Link2 className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => toggleStaffField(ic, 'check_in_enabled')} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500" title={ic.check_in_enabled ? 'Pause check-ins' : 'Enable check-ins'}>
                                  <Send className={`w-3.5 h-3.5 ${ic.check_in_enabled ? 'text-[#0202ff]' : ''}`} />
                                </button>
                                <button onClick={() => { setEditingStaff(ic); setShowStaffDialog(true); }} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500" title="Edit">
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => handleDeleteStaff(ic)} className="p-1.5 rounded-md hover:bg-red-50 text-red-500" title="Remove">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      }
                      const statusCfg = STATUS_CONFIG[user.account_status || 'active'] || STATUS_CONFIG.active;
                      const taxonomy = taxonomyFor(user.client_id);
                      const alignment = deriveAlignment(user, taxonomy);
                      const alignmentMeta = statusMeta(alignment.status);
                      return (
                        <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-2.5">
                            <Checkbox checked={selectedUsers.includes(user.id)} onCheckedChange={(c) => handleSelectUser(user.id, c)} />
                          </td>
                          <td className="px-4 py-2.5 cursor-pointer" onClick={() => setSelectedUserEmail(user.email)}>
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-[#0202ff]/10 flex items-center justify-center flex-shrink-0">
                                <span className="text-xs font-bold text-[#0202ff]">{(user.full_name || user.email || '?')[0].toUpperCase()}</span>
                              </div>
                              <div>
                                <p className="font-medium text-gray-900 hover:text-[#0202ff] transition-colors">{user.full_name || user.email}</p>
                                {user.display_name && <p className="text-xs text-gray-400">{user.display_name}</p>}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-gray-500 text-xs">{user.email}</td>
                          <td className="px-4 py-2.5">
                            <div className="flex flex-col gap-1">
                              <span className="text-xs text-gray-700">{getOrganizationName(user)}</span>
                              <span className="text-xs text-gray-400">{user.current_role || '—'}</span>
                              <div className="flex items-center gap-1.5">
                                <span className={`inline-flex items-center px-1.5 py-0 rounded text-[10px] font-medium border ${alignmentMeta.className}`}>
                                  {alignmentMeta.label}
                                </span>
                                {alignment.status !== 'confirmed' && (
                                  <span className="text-[10px] text-gray-400 truncate max-w-[140px]">
                                    {profileSummary(taxonomy, alignment.suggested_tier_id, alignment.suggested_track_id) ||
                                      profileSummary(taxonomy, alignment.tier_id, alignment.track_id)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
                              {FRIENDLY_ROLES[user.app_role] || user.app_role || 'User'}
                            </span>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex flex-col gap-1">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${statusCfg.className}`}>
                                {statusCfg.label}
                              </span>
                              <ExpirationStatusBadge user={user} />
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-gray-400">
                            {user.last_login ? format(new Date(user.last_login), 'MMM d, yyyy') : 'Never'}
                          </td>
                          <td className="px-4 py-2.5">
                            <AccountActionsMenu
                              user={user}
                              onViewDetails={() => setSelectedUserEmail(user.email)}
                              onEdit={() => handleEditUser(user)}
                              onAssignRole={() => { setSelectedUserForRole(user); setShowAssignRoleModal(true); }}
                              onDelete={() => setUserToDelete(user)}
                              onProxy={() => handleProxyAsUser(user)}
                              isImpersonating={isImpersonating}
                              impersonatingAction={impersonating}
                              onSuccess={loadData}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {processedUsers.length === 0 && (
                <div className="py-12 text-center">
                  <Users className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">No users match your filters</p>
                  <button onClick={resetFilters} className="mt-2 text-xs text-[#0202ff] hover:underline">Clear filters</button>
                </div>
              )}

              {totalPages > 1 && (
                <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
                  <p className="text-xs text-gray-500">
                    Showing {((currentPage - 1) * usersPerPage) + 1}–{Math.min(currentPage * usersPerPage, processedUsers.length)} of {processedUsers.length}
                  </p>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>Previous</Button>
                    <span className="text-xs text-gray-500 px-2">Page {currentPage} of {totalPages}</span>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>Next</Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'roles' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input placeholder="Search roles..." value={roleSearchQuery} onChange={(e) => setRoleSearchQuery(e.target.value)} className="pl-9 h-9" />
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowBulkRoleAssignment(true)}>
                  <Upload className="w-4 h-4 mr-1.5" /> Bulk Assign
                </Button>
                <Button size="sm" onClick={handleCreateRole} style={{ backgroundColor: '#0202ff' }} className="hover:opacity-90">
                  <Plus className="w-4 h-4 mr-1.5" /> Create Role
                </Button>
              </div>
            </div>

            {selectedRoles.length > 0 && (
              <BulkRoleActions selectedRoles={selectedRoles} onSuccess={loadData} onClearSelection={() => setSelectedRoles([])} />
            )}

            {/* Role list — full width */}
            <div className="space-y-3">
              {filteredRoles.length > 0 && (
                <div className="flex items-center gap-2 mb-1">
                  <Checkbox
                    checked={selectedRoles.length > 0 && selectedRoles.length === filteredRoles.filter(r => !r.is_system_role).length}
                    onCheckedChange={handleSelectAllRoles}
                  />
                  <span className="text-xs text-gray-500">Select all custom roles</span>
                </div>
              )}

              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredRoles.map(role => (
                  <div key={role.id} className={`bg-white rounded-xl border p-3 hover:shadow-sm transition-all ${selectedRoles.some(r => r.id === role.id) ? 'border-[#0202ff] ring-1 ring-[#0202ff]/20' : 'border-gray-200'}`}>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        {!role.is_system_role && (
                          <Checkbox checked={selectedRoles.some(r => r.id === role.id)} onCheckedChange={(c) => handleSelectRole(role.id, c)} />
                        )}
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: (role.color || '#6366f1') + '20' }}>
                          <Shield className="w-4 h-4" style={{ color: role.color || '#6366f1' }} />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">{role.role_name}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{role.permissions?.length || 0} perms · {role.user_count || 0} users</p>
                        </div>
                      </div>
                      {!role.is_system_role && (
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEditRole(role)}>
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDeleteRole(role)} disabled={role.user_count > 0}>
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                          </Button>
                        </div>
                      )}
                    </div>
                    {role.description && <p className="text-xs text-gray-500 mt-2 ml-10">{role.description}</p>}
                    {role.is_system_role && <span className="ml-10 mt-1.5 inline-block text-xs text-gray-400 bg-gray-50 px-2 py-0.5 rounded">System Role</span>}
                  </div>
                ))}
              </div>

              {filteredRoles.length === 0 && (
                <div className="bg-white rounded-xl border border-gray-200 py-12 text-center">
                  <Shield className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">No roles found</p>
                  {!roleSearchQuery && <button onClick={handleCreateRole} className="mt-2 text-xs text-[#0202ff] hover:underline">Create your first role</button>}
                </div>
              )}
            </div>

            {/* Permission Coverage + Role Hierarchy — side by side below roles */}
            <PermissionDependencyViewer selectedPermissions={selectedPermissions} allPermissions={permissions} />
          </div>
        )}

    </PageWrapper>

      {/* Modals & Panels */}
      <AnimatePresence>
        {selectedUserEmail && (
          <UserDetailPanel userEmail={selectedUserEmail} onClose={() => setSelectedUserEmail(null)} viewContext="admin" />
        )}
      </AnimatePresence>

      <Dialog open={showBulkUpload} onOpenChange={setShowBulkUpload}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Upload CSV</DialogTitle></DialogHeader>
          <BulkUserUpload onCancel={() => setShowBulkUpload(false)} onSuccess={() => { setShowBulkUpload(false); loadData(); }} clientId={clientId} createdByEmail={currentUser?.email} />
        </DialogContent>
      </Dialog>

      <EditUserModal
        open={showEditUserModal} onOpenChange={setShowEditUserModal}
        editingUser={editingUser} setEditingUser={setEditingUser}
        onSave={handleUpdateUser} clients={clients} partners={partners}
        addonRoles={addonRoles} isPlatformAdmin={isPlatformAdmin} allUsers={users}
        customerAccounts={customerAccounts}
        onCustomerCreated={async () => {
          const accounts = await filterAll(base44.entities.CustomerAccount, {}, { sort: '-created_date' });
          setCustomerAccounts(accounts || []);
        }}
      />

      <Dialog open={showAssignRoleModal} onOpenChange={setShowAssignRoleModal}>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign Role — {selectedUserForRole?.full_name}</DialogTitle></DialogHeader>
          <div className="space-y-2 mt-2">
            {roles.filter(r => !r.is_system_role).map(role => (
              <button key={role.id} onClick={() => handleSaveRoleAssignment(role.id)} className="w-full flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:border-[#0202ff] hover:bg-[#0202ff]/5 transition-all text-left">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: (role.color || '#6366f1') + '20' }}>
                  <Shield className="w-4 h-4" style={{ color: role.color || '#6366f1' }} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{role.role_name}</p>
                  <p className="text-xs text-gray-400">{role.permissions?.length || 0} permissions</p>
                </div>
              </button>
            ))}
            {roles.filter(r => !r.is_system_role).length === 0 && (
              <div className="text-center py-8 text-gray-400 text-sm">No custom roles available</div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <CreateRoleModal
        open={showCreateRoleModal} onOpenChange={setShowCreateRoleModal}
        editingRole={editingRole} roleFormData={roleFormData} setRoleFormData={setRoleFormData}
        selectedPermissions={selectedPermissions} groupedPermissions={groupedPermissions}
        onTogglePermission={(k) => setSelectedPermissions(prev => prev.includes(k) ? prev.filter(p => p !== k) : [...prev, k])}
        onSave={handleSaveRole}
      />

      <InviteUserModal open={showInviteModal} onOpenChange={setShowInviteModal} onSuccess={loadData} isPlatformAdmin={isPlatformAdmin} />

      <MergeUsersDialog
        open={showMergeUsers}
        onOpenChange={setShowMergeUsers}
        users={users}
        onMerged={loadData}
      />

      <AlertDialog open={!!userToDelete} onOpenChange={(open) => { if (!open && !deletingUser) setUserToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this user?</AlertDialogTitle>
            <AlertDialogDescription>
              {userToDelete?.full_name || userToDelete?.email} will be removed from the app and lose access. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingUser}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => { event.preventDefault(); handleDeleteUser(); }}
              disabled={deletingUser}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {deletingUser ? 'Deleting…' : 'Delete user'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BulkRoleAssignment open={showBulkRoleAssignment} onClose={() => setShowBulkRoleAssignment(false)} onSuccess={loadData} />

      {showBulkEditCSV && <BulkUserEditCSV users={users} onSuccess={loadData} onClose={() => setShowBulkEditCSV(false)} />}

      <StaffEditDialog
        open={showStaffDialog}
        onOpenChange={setShowStaffDialog}
        editingIC={editingStaff}
        clientId={clientId}
        client={clients.find((c) => c.id === clientId) || null}
        clients={clients}
        createdByEmail={currentUser?.email}
        users={users}
        customerAccounts={customerAccounts}
        onSaved={() => { setEditingStaff(null); reloadStaff(); }}
      />

      <ICRosterCSVUpload
        open={showStaffCsvUpload}
        onClose={() => setShowStaffCsvUpload(false)}
        onDone={() => reloadStaff()}
        clientId={clientId}
        createdByEmail={currentUser?.email}
      />
    </>
  );
}

export default withAuthProtection(UserManagement, ['Admin Level 2', 'Super Administrator', 'Platform Admin', 'Partner Business Administrator']);