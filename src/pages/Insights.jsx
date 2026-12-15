import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Brain,
  Users,
  RefreshCw,
  FileText,
  FileDown,
  Loader2,
  GraduationCap
} from "lucide-react";
import { useAuth } from "@/components/useAuth";
import { toast } from "sonner";
import { withAuthProtection } from "@/components/hoc/withAuthProtection";
import { useOrgSettings } from "@/lib/orgSettings";
import SubNavMenu from "@/components/common/SubNavMenu";
import MVPPageLayout from "@/components/mvp/MVPPageLayout";
import { useActiveClientId } from "@/components/contexts/ClientContext";

// Import insights views directly (not lazy) to avoid module resolution issues
import MyInsightsView from "@/components/dashboard/insights/MyInsightsView";
import TeamInsightsView from "@/components/dashboard/insights/TeamInsightsView";
import OrgInsightsView from "@/components/dashboard/insights/OrgInsightsView";
import ProgramAdminInsightsView from "@/components/dashboard/insights/ProgramAdminInsightsView";
import PortfolioInsightsView from "@/components/portfolio/PortfolioInsightsView";

const VIEW_SCOPES = {
  MY: 'my',
  TEAM: 'team',
  PORTFOLIO: 'portfolio',
  ADMIN: 'admin',
  ORG: 'org'
};

function Insights() {
  const { 
    user, 
    appRole, 
    isPlatformAdmin, 
    isSuperAdmin, 
    isPartnerBusinessAdmin,
    isManagerOfManagers,
    isOrgLeader,
    isProgramManager,
    hasPermission 
  } = useAuth();
  const organization = useOrgSettings();
  // Which organisation the Hub is scoped to. Platform Admins may have none
  // selected, in which case every figure on screen is pooled across clients.
  const activeClientId = useActiveClientId();
  const canExportCsv = organization.reporting.enabled_export_formats.includes("csv");
  const canExportPdf = organization.reporting.enabled_export_formats.includes("pdf");

  // Read ?tab= from URL to allow direct deep-linking
  const urlParams = new URLSearchParams(window.location.search);
  const tabParam = urlParams.get('tab');
  const forcedOrgView = tabParam === 'org';
  const forcedPortfolioView = tabParam === 'portfolio';

  // Platform Admins / Analysts / HR Admins should see org-wide intelligence by default
  const getInitialView = () => {
    if (tabParam === 'org') return VIEW_SCOPES.ORG;
    if (tabParam === 'portfolio') return VIEW_SCOPES.PORTFOLIO;

    // The organization's chosen landing view (Organization Settings → Reporting).
    const landingView = {
      org: VIEW_SCOPES.ORG,
      team: VIEW_SCOPES.TEAM,
      personal: VIEW_SCOPES.MY,
    }[organization.reporting.default_landing_view];
    if (landingView) return landingView;

    if (appRole === 'HRBP') return VIEW_SCOPES.ORG;
    const ORG_DEFAULT_ROLES = ['Platform Admin', 'Super Administrator', 'Partner Business Administrator', 'Analyst', 'Executive', 'Admin Level 2', 'Admin Level 1'];
    if (ORG_DEFAULT_ROLES.includes(appRole)) return VIEW_SCOPES.ORG;
    return VIEW_SCOPES.MY;
  };
  
  const [currentView, setCurrentView] = useState(getInitialView());
  const viewActionsRef = useRef({});
  const [loading, setLoading] = useState(false);

  // Reset action handlers when switching views so stale exports don't fire
  useEffect(() => {
    viewActionsRef.current = {};
  }, [currentView]);
  const [refreshing, setRefreshing] = useState(false);
  const [exportingCSV, setExportingCSV] = useState(false);
  const [exportingPDF, setExportingPDF] = useState(false);
  const [metrics, setMetrics] = useState({
    totalInsights: 0,
    actionItems: 0,
    completionRate: 0
  });

  // Determine user permissions for different views using explicit add-on permissions
  const canViewPersonal = hasPermission('personal.insights.view');
  const canViewTeamInsights = hasPermission('team.insights.view');
  // Org analytics: explicit permission OR role-level access for Analyst / HR Admin / Super Admin / Platform Admin
  const ORG_ANALYTICS_ROLES = ['Platform Admin', 'Super Administrator', 'Partner Business Administrator', 'Analyst', 'Executive', 'Admin Level 2', 'Admin Level 1', 'HRBP'];
  const canViewOrgInsights = hasPermission('analytics.insights.view') || ORG_ANALYTICS_ROLES.includes(appRole);

  // Portfolio view: HRBP portfolio now lives in the Hub's HRBP lens (Portfolio Health tab)
  const canViewPortfolio = false;

  // Program admin insights require program management permissions
  const canViewAdminInsights = hasPermission('programs.view');

  // Set default view based on available tabs when role changes
  useEffect(() => {
    const tabs = [];
    if (canViewPersonal) tabs.push(VIEW_SCOPES.MY);
    if (canViewTeamInsights) tabs.push(VIEW_SCOPES.TEAM);
    if (canViewPortfolio) tabs.push(VIEW_SCOPES.PORTFOLIO);
    if (canViewAdminInsights) tabs.push(VIEW_SCOPES.ADMIN);
    if (canViewOrgInsights) tabs.push(VIEW_SCOPES.ORG);
    
    if (tabs.length > 0 && !tabs.includes(currentView)) {
      // Default to appropriate tab based on role
      if (canViewPortfolio && tabs.includes(VIEW_SCOPES.PORTFOLIO)) {
        setCurrentView(VIEW_SCOPES.PORTFOLIO);
      } else if (isOrgLeader && tabs.includes(VIEW_SCOPES.ORG)) {
        setCurrentView(VIEW_SCOPES.ORG);
      } else if (isProgramManager && tabs.includes(VIEW_SCOPES.ADMIN)) {
        setCurrentView(VIEW_SCOPES.ADMIN);
      } else {
        setCurrentView(tabs[0]);
      }
    }
  }, [appRole, canViewPersonal, canViewTeamInsights, canViewPortfolio, canViewAdminInsights, canViewOrgInsights, isOrgLeader, isProgramManager]);

  // Get role display name
  const getRoleDisplayName = () => {
    const roleNames = {
      'Platform Admin': 'Platform Administrator',
      'Super Administrator': 'Super Administrator',
      'Partner Business Administrator': 'Partner Administrator',
      'Analyst': 'Analyst',
      'Admin Level 2': 'HR Admin',
      'Admin Level 1': 'Program Admin',
      'User Level 2': 'Team Leader',
      'User Level 1': 'User'
    };
    return roleNames[appRole] || appRole;
  };

  // Header configuration based on current view
  const headerConfig = React.useMemo(() => {
    const roleBadge = { text: getRoleDisplayName(), style: { backgroundColor: 'transparent', color: 'white', border: '1px solid white' } };
    
    switch (currentView) {
      case VIEW_SCOPES.MY:
        return {
          title: 'Insights',
          subtitle: 'AI-powered recommendations for leadership development',
          badges: [
            roleBadge,
            { text: `${metrics.totalInsights} Insights`, style: { backgroundColor: 'transparent', color: 'white', border: '1px solid white' } },
            { text: `${metrics.actionItems} Actions`, style: { backgroundColor: 'transparent', color: 'white', border: '1px solid white' } }
          ]
        };
      case VIEW_SCOPES.TEAM:
        return {
          title: 'Team Insights',
          subtitle: 'AI-powered insights to develop and manage the team',
          badges: [
            roleBadge,
            { text: `${metrics.totalInsights} Insights`, style: { backgroundColor: 'transparent', color: 'white', border: '1px solid white' } },
            { text: `${metrics.completionRate}% Completion`, style: { backgroundColor: 'transparent', color: 'white', border: '1px solid white' } }
          ]
        };
      case VIEW_SCOPES.ADMIN:
        return {
          title: 'Administration Insights',
          subtitle: 'AI-powered intelligence for managed programs and participants',
          badges: [
            roleBadge,
            { text: `${metrics.totalInsights} Programs`, style: { backgroundColor: 'transparent', color: 'white', border: '1px solid white' } },
            { text: `${metrics.completionRate}% Avg Progress`, style: { backgroundColor: 'transparent', color: 'white', border: '1px solid white' } }
          ]
        };
      case VIEW_SCOPES.ORG:
        return {
          title: 'Leadership Intelligence Hub',
          subtitle: isPlatformAdmin && !activeClientId
            ? 'Pooled across all clients — select a client to scope these figures'
            : 'Analytics and strategic insights',
          badges: [
            roleBadge,
            { text: `${metrics.totalInsights} ${isPlatformAdmin ? (activeClientId ? 'Client' : 'Clients pooled') : 'Insights'}`, style: { backgroundColor: 'transparent', color: 'white', border: '1px solid white' } },
            { text: `${metrics.completionRate}% Completion`, style: { backgroundColor: 'transparent', color: 'white', border: '1px solid white' } }
          ]
        };
      default:
        return {
          title: 'Insights',
          subtitle: 'AI-powered leadership insights',
          badges: [roleBadge]
        };
    }
  }, [currentView, appRole, metrics, isPlatformAdmin, activeClientId]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      if (viewActionsRef.current?.refresh) {
        viewActionsRef.current.refresh();
        toast.success('Insights refreshed');
      } else {
        toast.info('Refresh not available for this view');
      }
    } catch (error) {
      toast.error('Failed to refresh insights');
    } finally {
      setRefreshing(false);
    }
  };

  const handleExportCSV = async () => {
    setExportingCSV(true);
    try {
      if (viewActionsRef.current?.exportCSV) {
        viewActionsRef.current.exportCSV();
      } else {
        toast.info('CSV export not available for this view');
      }
    } catch (error) {
      toast.error('Failed to export CSV');
    } finally {
      setExportingCSV(false);
    }
  };

  const handleExportPDF = async () => {
    setExportingPDF(true);
    try {
      if (viewActionsRef.current?.exportPDF) {
        viewActionsRef.current.exportPDF();
      } else {
        toast.info('PDF export not available for this view');
      }
    } catch (error) {
      toast.error('Failed to export PDF');
    } finally {
      setExportingPDF(false);
    }
  };

  // View toggle tabs - only include tabs user has access to
  // When navigated via MVP nav (?tab=org), only show the Leadership Intelligence Hub tab
  const viewTabs = forcedOrgView
    ? (canViewOrgInsights ? [{ id: VIEW_SCOPES.ORG, label: 'Leadership Intelligence Hub', icon: Brain }] : [])
    : forcedPortfolioView
    ? (canViewPortfolio ? [{ id: VIEW_SCOPES.PORTFOLIO, label: 'Portfolio', icon: Users }] : [])
    : [
        ...(canViewPersonal ? [{ id: VIEW_SCOPES.MY, label: 'Insights', icon: Brain }] : []),
        ...(canViewTeamInsights ? [{ id: VIEW_SCOPES.TEAM, label: 'Team Insights', icon: Users }] : []),
        ...(canViewPortfolio ? [{ id: VIEW_SCOPES.PORTFOLIO, label: 'Portfolio', icon: Users }] : []),
        ...(canViewAdminInsights ? [{ id: VIEW_SCOPES.ADMIN, label: 'Administration Insights', icon: GraduationCap }] : []),
        ...(canViewOrgInsights ? [{ id: VIEW_SCOPES.ORG, label: 'Leadership Intelligence Hub', icon: Brain }] : [])
      ];

  // If forcedOrgView (?tab=org), always show ORG regardless of permission load timing.
  // Otherwise fall back to personal insights if no tabs resolved yet.
  const effectiveView = forcedOrgView ? VIEW_SCOPES.ORG : (forcedPortfolioView ? VIEW_SCOPES.PORTFOLIO : (viewTabs.length === 0 ? VIEW_SCOPES.MY : currentView));

  const renderInsightsContent = () => {
    switch (effectiveView) {
      case VIEW_SCOPES.MY:
        return <MyInsightsView user={user} onMetricsUpdate={setMetrics} />;
      case VIEW_SCOPES.TEAM:
        return <TeamInsightsView user={user} onMetricsUpdate={setMetrics} />;
      case VIEW_SCOPES.PORTFOLIO:
        return <PortfolioInsightsView user={user} onMetricsUpdate={setMetrics} />;
      case VIEW_SCOPES.ADMIN:
        return <ProgramAdminInsightsView />;
      case VIEW_SCOPES.ORG:
        return <OrgInsightsView user={user} onMetricsUpdate={setMetrics} actionsRef={viewActionsRef} />;
      default:
        return <MyInsightsView user={user} onMetricsUpdate={setMetrics} />;
    }
  };

  return (
    <MVPPageLayout
      title={headerConfig.title}
      subtitle={headerConfig.subtitle}
      action={
        <div className="flex flex-wrap items-center gap-2">
          {viewTabs.length > 1 && (
            <SubNavMenu
              items={viewTabs}
              activeId={currentView}
              onItemClick={setCurrentView}
            />
          )}
          <Button
            onClick={handleRefresh}
            variant="ghost"
            size="icon"
            className="text-gray-600 hover:bg-gray-200"
            title="Refresh data"
            disabled={refreshing}
          >
            {refreshing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
          </Button>
          <Button
            onClick={handleExportCSV}
            variant="ghost"
            size="icon"
            className={`text-gray-600 hover:bg-gray-200 ${canExportCsv ? "" : "hidden"}`}
            title="Export to CSV"
            disabled={exportingCSV}
          >
            {exportingCSV ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
          </Button>
          <Button
            onClick={handleExportPDF}
            variant="ghost"
            size="icon"
            className={`text-gray-600 hover:bg-gray-200 ${canExportPdf ? "" : "hidden"}`}
            title="Export to PDF"
            disabled={exportingPDF}
          >
            {exportingPDF ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileDown className="w-4 h-4" />
            )}
          </Button>
        </div>
      }
    >
      {renderInsightsContent()}
    </MVPPageLayout>
  );
}

export default withAuthProtection(Insights, [
  'Platform Admin', 
  'Super Administrator', 
  'Partner Business Administrator', 
  'Analyst',
  'Executive',
  'HRBP',
  'Admin Level 1', 
  'Admin Level 2', 
  'User Level 1', 
  'User Level 2'
]);