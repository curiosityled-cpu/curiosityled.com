import React, { useState, useEffect, useRef, createContext, useContext } from "react";

export const SidebarContext = createContext({ collapsed: false });
export const useSidebar = () => useContext(SidebarContext);

import { useAuth } from "@/lib/AuthContext";
import { base44 } from "@/api/base44Client";
import {
  Brain, Target, Home, BarChart2, Users, LogOut, Menu, X,
  ChevronRight, ChevronLeft, Bell, User, ArrowLeft,
  Settings, Shield, ShieldCheck, UserCog, Dumbbell, Sun, Moon, ChevronDown, FolderOpen,
  ClipboardList, Layers, Network, GraduationCap, PenLine, Lock, Bot, LifeBuoy, Plug, FlaskConical,
  Compass } from "lucide-react";
import { useModuleAccess, PATH_MODULE_KEY } from "@/lib/moduleAccess";
import { useTheme } from "@/lib/ThemeContext";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import AtreusCoach from "@/components/ai/AtreusCoach";
import DraggableAtreusButton from "@/components/ai/DraggableAtreusButton";
import { AuthProvider as FullAuthProvider } from "@/components/useAuth";
import ImpersonationBanner from "@/components/ImpersonationBanner";
import { AtreusProvider, useAtreusChat } from "@/components/ai/AtreusContext";
import ErrorBoundary from "@/components/ErrorBoundary";
import FirstLoginLinker from "@/components/provisioning/FirstLoginLinker";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger } from
"@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { ClientProvider, useClient } from "@/components/contexts/ClientContext";
import ClientSwitcher from "@/components/mvp/ClientSwitcher";
import ClientSelectionGate from "@/components/mvp/ClientSelectionGate";

// Role detection helpers
export const getMVPRole = (appRole) => {
  if (!appRole) return 'manager';
  if (appRole === 'User Level 1' || appRole === 'User Level 2' || appRole === 'user') return 'manager';
  if (appRole === 'Admin Level 1' || appRole === 'Leadership Coach' || appRole === 'Consultant' || appRole === 'Admin Level 2' || appRole === 'Super Administrator' || appRole === 'Platform Admin' || appRole === 'Partner Business Administrator' || appRole === 'admin') return 'buyer';
  if (appRole === 'HRBP') return 'hrbp';
  if (appRole === 'Analyst') return 'analyst';
  if (appRole === 'Executive') return 'executive';
  // Default unknown roles to 'manager' so they always reach the /today experience
  return 'manager';
};

// Friendly display labels for app roles (shown to end users)
export const getFriendlyRoleLabel = (appRole) => {
  const labels = {
    'User Level 1': 'User',
    'User Level 2': 'Team Leader',
    'Analyst': 'Analyst',
    'Executive': 'Executive',
    'HRBP': 'HR Business Partner',
    'Admin Level 1': 'Program Admin',
    'Leadership Coach': 'Leadership Coach',
    'Consultant': 'Consultant',
    'Admin Level 2': 'HR Admin',
    'Super Administrator': 'Super Administrator',
    'Partner Business Administrator': 'Partner Administrator',
    'Platform Admin': 'Platform Admin',
  };
  return labels[appRole] || appRole || 'User';
};

const NAV_CONFIG = {
  manager: [
  { label: 'Lead', path: '/today', icon: Home },
  { label: 'Perform', path: '/team', icon: Target },
  { label: 'Develop', path: '/my-development', icon: Dumbbell }],

  buyer: [
  { label: 'Lead', path: '/today', icon: Home },
  { label: 'Perform', path: '/team', icon: Target },
  { label: 'Develop', path: '/my-development', icon: Dumbbell },
  { label: 'Administration', icon: FolderOpen, group: true, children: [
     { label: 'Leadership Intelligence', path: '/Insights?tab=org', icon: Brain },
     { label: 'Development Manager', path: '/DevelopmentManager', icon: Users },
     { label: 'Performance Manager', path: '/PerformanceManager', icon: Target },
     { label: 'Talent Manager', path: '/talent-manager', icon: Layers },
     { label: 'Report Manager', path: '/report-builder-mvp', icon: BarChart2 },
     { label: 'User Management', path: '/UserManagement', icon: UserCog },
     ]}],

  analyst: [
  { label: 'Leadership Intelligence', path: '/Insights?tab=org', icon: Brain },
  { label: 'Perform', path: '/team', icon: Target },
  { label: 'Performance Manager', path: '/PerformanceManager', icon: Target },
  { label: 'Report Manager', path: '/report-builder-mvp', icon: BarChart2 }],

  executive: [
  { label: 'Leadership Intelligence', path: '/Insights?tab=org', icon: Brain },
  { label: 'Perform', path: '/team', icon: Target },
  { label: 'Report Manager', path: '/report-builder-mvp', icon: BarChart2 }],

  hrbp: [
  { label: 'Leadership Intelligence', path: '/Insights?tab=org', icon: Brain },
  { label: 'Perform', path: '/team', icon: Target },
  { label: 'Report Manager', path: '/report-builder-mvp', icon: BarChart2 }]

};

// Full wordmark lockups used in the expanded sidebar header.
// BBW = dark lettering (drawn for light surfaces), WBB = light lettering (dark surfaces).
const WORDMARK_LIGHT =
"https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/a426953be_CuriosityLedLogoBBW.png";
const WORDMARK_DARK =
"https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/5b84a7869_CuriosityLedLogoWBB.png";

const ROLE_LABELS = { manager: 'Manager', buyer: 'Administrator', analyst: 'Analyst', executive: 'Enterprise', hrbp: 'HR Business Partner' };
const ROLE_COLORS = {
  manager: 'bg-[#0202ff]/10 border-[#0202ff]/20 text-[#6699ff]',
  buyer: 'bg-violet-500/10 border-violet-500/20 text-violet-400',
  analyst: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
  executive: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  hrbp: 'bg-sky-500/10 border-sky-500/20 text-sky-400'
};

function MVPLayoutInner({ children }) {
  const { user } = useAuth();
  // The screen to the right of the navigation must follow an organisation switch.
  // Bumping this key remounts the page subtree, so every screen refetches against
  // the tenant just selected instead of showing the previous one until a refresh.
  const { activeClientId } = useClient();
  const [tenantKey, setTenantKey] = useState(0);
  const lastClientIdRef = useRef(null);
  useEffect(() => {
    // The first resolved client is the page's starting tenant — no remount for it.
    if (lastClientIdRef.current && activeClientId && activeClientId !== lastClientIdRef.current) {
      setTenantKey((key) => key + 1);
    }
    if (activeClientId) lastClientIdRef.current = activeClientId;
  }, [activeClientId]);
  // Package boundaries: a withheld module keeps its menu entry and shows as locked,
  // so the limitation is visible instead of looking like a missing feature.
  const { pathLocked } = useModuleAccess();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  // Collapse state survives page changes and reloads; only the arrow next to the logo changes it
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('cl-nav-collapsed') === 'true'; } catch { return false; }
  });
  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    setCollapsedGroup(null);
    try { localStorage.setItem('cl-nav-collapsed', String(next)); } catch { /* ignore */ }
  };
  const [mobileOpen, setMobileOpen] = useState(false);
  // While the sidebar is collapsed, a section (Administration) shows as one icon that opens its own flyout
  const [collapsedGroup, setCollapsedGroup] = useState(null);
  // Where that flyout pops up, anchored to the icon that opened it
  const [flyoutAnchor, setFlyoutAnchor] = useState({ top: 120, pointer: 40 });
  const [openGroups, setOpenGroups] = useState(() => {
    try {
      const saved = sessionStorage.getItem('mvp_openGroups');
      return saved ? JSON.parse(saved) : {};
    } catch { return {}; }
  });

  useEffect(() => {
    try { sessionStorage.setItem('mvp_openGroups', JSON.stringify(openGroups)); } catch {}
  }, [openGroups]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { isOpen: showAtreus, pendingContext, draftMessage, close: closeAtreus, clearPending, openWithContext } = useAtreusChat();
  const openAtreusDefault = () => openWithContext({});
  const [recentNotifications, setRecentNotifications] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user?.email) return;
    const fetchNotifications = async () => {
      try {
        const [unread, recent] = await Promise.all([
          base44.entities.Notification.filter({ user_email: user.email, is_read: false }, '-created_date', 100),
          base44.entities.Notification.filter({ user_email: user.email }, '-created_date', 5),
        ]);
        setUnreadCount(unread.length);
        setRecentNotifications(recent);
      } catch (e) {
        console.warn('Could not fetch notifications:', e?.message);
      }
    };
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [user?.email]);

  // Marks EVERY unread notification for this user as read, not just the few
  // previewed in the dropdown — otherwise the 60-second refresh restores the count.
  const markAllNotificationsRead = async () => {
    if (!user?.email) return;
    setUnreadCount(0);
    setRecentNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try {
      let res;
      do {
        res = await base44.entities.Notification.updateMany(
          { user_email: user.email, is_read: false },
          { $set: { is_read: true } }
        );
      } while (res?.has_more);
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const handleNotificationClick = (id) => {
    if (id) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setRecentNotifications((prev) => prev.map((n) => n.id === id ? { ...n, is_read: true } : n));
      base44.entities.Notification.update(id, { is_read: true }).catch(() => {});
    }
    navigate('/Notifications');
  };

  const mvpRole = getMVPRole(user?.app_role || user?.data?.app_role || user?.role || 'user');
  const isLeadershipCoach = (user?.app_role || user?.data?.app_role || user?.role) === 'Leadership Coach';
  const isConsultant = (user?.app_role || user?.data?.app_role || user?.role) === 'Consultant';
  const isCoachOrConsultant = isLeadershipCoach || isConsultant;
  const workspaceLabel = isConsultant ? 'Consulting' : 'Coaching';
  const workspacePath = isConsultant ? '/consultant-workspace' : '/coach-workspace';
  const baseNav = NAV_CONFIG[mvpRole] || [];
  // Leadership Coaches and Consultants get a dedicated workspace nav group alongside a trimmed
  // Administration group (no Leadership Intelligence Hub or User Management),
  // and no manager-facing Lead/Practice daily-cadence tools.
  const coachAdminLabels = ['Development Manager', 'Report Manager'];
  const isPlatformAdminRole = (user?.app_role || user?.data?.app_role || user?.role) === 'Platform Admin';
  const rawNavItems = isCoachOrConsultant && mvpRole === 'buyer'
    ? [
        { label: workspaceLabel, path: workspacePath, icon: ClipboardList },
        ...baseNav
          .filter(item => item.group)
          .map(item => ({
            ...item,
            children: (item.children || []).filter(child => coachAdminLabels.includes(child.label)),
          })),
      ]
    : baseNav;
  // Entries that do not belong to a role. The blog, the support inbox, the
  // compliance file and the Teams console are the Platform Admin's alone (Super
  // Administrators run a client tenant and have no business there). They are
  // appended rather than living in NAV_CONFIG, and the filter below strips them
  // defensively for anyone not entitled to them.
  const blogNavItem = { label: 'Blog', path: '/BlogManager', icon: PenLine };
  // Help is for everyone: it is the way back to an answer when a screen surprises you.
  const helpNavItem = { label: 'Help', path: '/help', icon: LifeBuoy };
  // The support inbox, the compliance file and the integration library are one
  // Platform Admin surface, reached through this single entry. The Microsoft
  // tenant (Teams) console lives inside the integration library, not here.
  const supportHubNavItem = { label: 'Support Hub', path: '/support-hub', icon: LifeBuoy };
  // The demonstration console is where the synthetic walkthrough tenants are
  // rebuilt and reshaped before a prospect sees them.
  const demoNavItem = { label: 'Demo Console', path: '/demo-console', icon: FlaskConical };
  // The Living Journey Design Lab is an isolated prototype: Platform Admin only,
  // never part of the learner's navigation.
  const livingJourneyNavItem = { label: 'Living Journey Lab', path: '/living-journey-preview', icon: Compass };
  const extraNavItems = [
    ...(isPlatformAdminRole ? [blogNavItem, supportHubNavItem, demoNavItem, livingJourneyNavItem] : []),
    helpNavItem,
  ];
  const hiddenNavPaths = isPlatformAdminRole ? [] : [blogNavItem.path, supportHubNavItem.path, demoNavItem.path, livingJourneyNavItem.path];
  const hasNavGroup = rawNavItems.some(item => item.group);
  const navItems = rawNavItems
    .map(item => item.group
      ? { ...item, children: [...(item.children || []).filter(child => !hiddenNavPaths.includes(child.path)), ...extraNavItems] }
      : item)
    .concat(hasNavGroup ? [] : extraNavItems);

  // Determine if current page is a "sub-page" (not a core nav root)
  const coreNavPaths = navItems.flatMap(i => i.group ? i.children.map(c => c.path.split('?')[0]) : [i.path.split('?')[0]]);
  // The Living Journey Design Lab suppresses the global Atreus launcher: the
  // prototype shows its own clearly-labelled scripted Atreus moments instead.
  // Presentation only — no agent, permission or global behaviour is touched.
  const inDesignLab = location.pathname.startsWith('/living-journey-preview');

  const isSubPage = !coreNavPaths.includes(location.pathname) &&
    location.pathname !== '/' &&
    location.pathname !== '/my-leadership';

  const handleLogout = () => base44.auth.logout().catch(() => {});

  const atreusContext = {
    pageType: location.pathname.replace('/', '') || 'dashboard',
    userRole: user?.app_role,
    mvpRole,
    userEmail: user?.email,
    user_name: user?.display_name || user?.data?.display_name || user?.full_name || user?.email,
    user_email: user?.email,
    path: location.pathname
  };

  const toggleGroup = (label) => setOpenGroups(prev => ({ ...prev, [label]: !prev[label] }));

  const NavItem = ({ item, showLabel = true, indent = false }) => {
    const Icon = item.icon;

    // Group/drawer item
    if (item.group) {
      const isGroupOpen = openGroups[item.label] ?? false;
      const anyChildActive = item.children?.some(child => location.pathname === child.path.split('?')[0]);
      if (!showLabel) {
        // Collapsed sidebar: the section collapses to a single icon that opens its flyout
        const isFlyoutOpen = collapsedGroup === item.label;
        const childActive = item.children?.some(child => location.pathname === child.path.split('?')[0]);
        const highlighted = isFlyoutOpen || childActive;
        return (
          <button
            onClick={(e) => {
              if (isFlyoutOpen) { setCollapsedGroup(null); return; }
              const rect = e.currentTarget.getBoundingClientRect();
              const iconCenter = rect.top + rect.height / 2;
              const estimatedHeight = Math.min(((item.children?.length || 4) * 38) + 46, window.innerHeight - 16);
              const top = Math.max(8, Math.min(iconCenter - 40, window.innerHeight - estimatedHeight - 8));
              setFlyoutAnchor({ top, pointer: Math.round(iconCenter - top) });
              setCollapsedGroup(item.label);
            }}
            title={item.label}
            className={`relative w-full flex items-center justify-center px-3 py-2.5 rounded-lg transition-all ${highlighted ? 'bg-[#0202ff] text-white shadow-sm' : ''}`}
            style={!highlighted ? { color: 'hsl(var(--muted-foreground))' } : {}}
            onMouseEnter={e => { if (!highlighted) { e.currentTarget.style.background = 'hsl(var(--muted))'; e.currentTarget.style.color = 'hsl(var(--foreground))'; } }}
            onMouseLeave={e => { if (!highlighted) { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'hsl(var(--muted-foreground))'; } }}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            <ChevronRight className="absolute right-1 w-3 h-3 opacity-60" />
          </button>
        );
      }
      return (
        <div>
          <button
            onClick={() => toggleGroup(item.label)}
            className={`w-full flex items-center justify-start text-left gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${anyChildActive ? 'text-[#0202ff]' : ''}`}
            style={{ color: anyChildActive ? undefined : 'hsl(var(--muted-foreground))' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'hsl(var(--muted))'; if (!anyChildActive) e.currentTarget.style.color = 'hsl(var(--foreground))'; }}
            onMouseLeave={e => { e.currentTarget.style.background = ''; if (!anyChildActive) e.currentTarget.style.color = 'hsl(var(--muted-foreground))'; }}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1">{item.label}</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isGroupOpen ? 'rotate-180' : ''}`} />
          </button>
          {isGroupOpen && (
            <div className="mt-0.5 ml-3 pl-3 border-l border-border space-y-0.5">
              {item.children?.map(child => <NavItem key={child.path} item={child} showLabel={true} indent={true} />)}
            </div>
          )}
        </div>
      );
    }

    // Regular nav item
    const itemPath = item.path.split('?')[0].split('#')[0];
    const isActive = location.pathname === itemPath ||
      (itemPath === '/today' && (location.pathname === '/my-leadership' || location.pathname === '/'));
    const [navPathname, navSearch] = item.path.split('?');
    const itemLocked = pathLocked(itemPath);
    return (
      <Link
        to={{ pathname: navPathname, search: navSearch ? `?${navSearch}` : '' }}
        onClick={() => setMobileOpen(false)}
        title={itemLocked ? `${item.label} — not included in your package` : (!showLabel ? item.label : undefined)}
        className={`flex items-center gap-2.5 rounded-lg font-medium transition-all ${
          indent ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2.5 text-sm'
        } ${
          isActive ? 'bg-[#0202ff] text-white shadow-sm' : ''
        } ${!showLabel ? 'justify-center' : ''} ${itemLocked && !isActive ? 'opacity-70' : ''}`}
        style={!isActive ? { color: 'hsl(var(--muted-foreground))' } : {}}
        onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = 'hsl(var(--muted))'; e.currentTarget.style.color = 'hsl(var(--foreground))'; }}}
        onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = ''; e.currentTarget.style.color = 'hsl(var(--muted-foreground))'; }}}>
        <Icon className={`flex-shrink-0 ${indent ? 'w-3.5 h-3.5' : 'w-4 h-4'}`} />
        {showLabel && <span className="flex-1 truncate">{item.label}</span>}
        {showLabel && itemLocked && <Lock className="w-3 h-3 flex-shrink-0" />}
        {showLabel && !itemLocked && isActive && <ChevronRight className="w-3 h-3" />}
      </Link>
    );
  };

  const sidebarWidth = collapsed ? 'w-16' : 'w-64';

  // Sidebar surface tokens (CSS vars adapt to theme)
  const sidebarBg = 'hsl(var(--sidebar-background))';
  const sidebarBorder = '1px solid hsl(var(--sidebar-border))';
  const headerBg = 'hsl(var(--card))';

  return (
    <SidebarContext.Provider value={{ collapsed }}>
    <div className={`${isDark ? 'cl-dark' : ''} lead-canvas min-h-screen flex bg-background`}>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden sm:flex flex-col ${sidebarWidth} fixed inset-y-0 left-0 z-20 transition-all duration-200`}
        style={{ background: sidebarBg, borderRight: sidebarBorder }}
      >
        {/* Logo + Collapse Toggle */}
        <div
          className={`flex items-center min-h-[6rem] py-3 ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}
          style={{ borderBottom: sidebarBorder }}
        >
          {!collapsed &&
          <button
            onClick={() => navigate('/')}
            className="flex items-center flex-1 min-w-0 rounded-lg transition-opacity hover:opacity-80"
            title="Curiosity Led — Home"
          >
              <img
              src={isDark ? WORDMARK_DARK : WORDMARK_LIGHT}
              alt="Curiosity Led"
              className="w-full h-auto object-contain object-left" />
            </button>
          }
          {collapsed &&
          <button
            onClick={() => navigate('/')}
            className="rounded-lg transition-opacity hover:opacity-80"
            title="Home"
          >
            <img
              src={isDark ? "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/329f40d48_Untitleddesign.png" : "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/5761758bf_CuriosityLegLogo.png"}
              alt="Curiosity Led"
              className="w-12 h-12 object-contain" />
          </button>
          }
          <button
            onClick={toggleCollapsed}
            className="p-1.5 rounded-lg flex-shrink-0 transition-colors"
            style={collapsed
              ? { position: 'absolute', right: 0, transform: 'translateX(50%)', background: sidebarBg, border: sidebarBorder, color: 'hsl(220 8% 48%)' }
              : { color: 'hsl(220 8% 48%)' }
            }
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 space-y-1">
          {navItems.map((item) =>
          <NavItem key={item.path || item.label} item={item} showLabel={!collapsed} />
          )}
        </nav>

        {/* User footer */}
        <div className="p-2" style={{ borderTop: sidebarBorder }}>
          {/* Partner administrators pick which organisation they are working in */}
          {!collapsed && <div className="px-1 pb-2"><ClientSwitcher /></div>}
          {!collapsed ?
          <div className="flex items-center gap-1 px-2 py-2 rounded-lg">
              <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'hsl(var(--primary)/0.15)' }}>
                <span className="text-xs font-bold" style={{ color: 'hsl(var(--ring))' }}>
                  {(user?.display_name || user?.data?.display_name || user?.full_name)?.[0] || user?.email?.[0] || '?'}
                </span>
              </div>
              <div className="flex-1 min-w-0 px-1">
                <p className="text-xs font-medium truncate" style={{ color: 'hsl(var(--foreground))' }}>{user?.display_name || user?.data?.display_name || user?.full_name || user?.email}</p>
              </div>
              {/* Theme toggle */}
              <button
                onClick={toggleTheme}
                className="h-7 w-7 flex items-center justify-center rounded-lg transition-colors flex-shrink-0"
                style={{ color: 'hsl(var(--muted-foreground))' }}
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
              {/* Notifications */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-7 w-7 relative" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    <Bell className="w-3.5 h-3.5" />
                    {unreadCount > 0 &&
                  <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#0202ff] text-white text-[9px] flex items-center justify-center font-bold">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                  }
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" align="end" className="w-72">
                  <div className="px-3 py-2 border-b">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm">Notifications</p>
                        {unreadCount > 0 && <p className="text-xs text-muted-foreground">{unreadCount} unread</p>}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          className="text-xs font-medium hover:underline disabled:opacity-50"
                          style={{ color: '#0202ff' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            markAllNotificationsRead();
                          }}
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>
                  </div>
                  {recentNotifications.length === 0 ?
                <div className="px-3 py-6 text-center text-muted-foreground text-sm">No notifications yet</div> :
                recentNotifications.map((n) =>
                <DropdownMenuItem key={n.id} onClick={() => handleNotificationClick(n.id)} className="px-3 py-2.5 cursor-pointer">
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium truncate ${!n.is_read ? '' : 'text-muted-foreground'}`}>{n.title}</p>
                          <p className="text-xs text-muted-foreground truncate">{n.message}</p>
                        </div>
                        {!n.is_read && <span className="w-2 h-2 rounded-full bg-[#0202ff] flex-shrink-0 ml-2" />}
                      </DropdownMenuItem>
                )
                }
                  <div className="border-t px-3 py-2">
                    <DropdownMenuItem onClick={() => navigate('/Notifications')} className="cursor-pointer justify-center text-sm font-medium text-[#0202ff] hover:text-[#0101dd]">
                      View all notifications
                    </DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
              {/* Profile */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-7 w-7" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    <User className="w-3.5 h-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" align="end" className="w-56">
                  <div className="px-3 py-2">
                    <p className="text-sm font-semibold">{user?.display_name || user?.data?.display_name || user?.full_name}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                    <Badge variant="outline" className="text-xs mt-1">{user?.data?.current_role || user?.current_role || getFriendlyRoleLabel(user?.app_role)}</Badge>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/Profile')} className="cursor-pointer"><User className="w-4 h-4 mr-2" /> My Profile</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/Settings')} className="cursor-pointer"><Settings className="w-4 h-4 mr-2" /> Settings</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/PrivacySettings')} className="cursor-pointer"><Shield className="w-4 h-4 mr-2" /> Privacy & Security</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-500"><LogOut className="w-4 h-4 mr-2" /> Log Out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div> :
          <div className="flex flex-col items-center gap-1">
              <button
                onClick={toggleTheme}
                className="w-9 h-9 flex items-center justify-center rounded-lg transition-colors"
                style={{ color: 'hsl(var(--muted-foreground))' }}
                title={isDark ? 'Light mode' : 'Dark mode'}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="w-9 h-9 relative" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 &&
                  <span className="absolute top-0 right-0 w-3.5 h-3.5 rounded-full bg-[#0202ff] text-white text-[9px] flex items-center justify-center font-bold">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                  }
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="right" align="end" className="w-72">
                  <div className="px-3 py-2 border-b">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-sm">Notifications</p>
                      {unreadCount > 0 && (
                        <button
                          className="text-xs font-medium hover:underline disabled:opacity-50"
                          style={{ color: '#0202ff' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            markAllNotificationsRead();
                          }}
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>
                  </div>
                  {recentNotifications.length === 0 ?
                <div className="px-3 py-4 text-center text-muted-foreground text-sm">No notifications yet</div> :
                recentNotifications.map((n) =>
                <DropdownMenuItem key={n.id} onClick={() => handleNotificationClick(n.id)} className="px-3 py-2.5 cursor-pointer">
                        <p className="text-sm truncate">{n.title}</p>
                      </DropdownMenuItem>
                )
                }
                  <div className="border-t px-3 py-2">
                    <DropdownMenuItem onClick={() => navigate('/Notifications')} className="cursor-pointer justify-center text-sm font-medium text-[#0202ff] hover:text-[#0101dd]">
                      View all notifications
                    </DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="w-9 h-9" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    <User className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="right" align="end" className="w-56">
                  <div className="px-3 py-2">
                    <p className="text-sm font-semibold">{user?.display_name || user?.full_name}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/Profile')} className="cursor-pointer"><User className="w-4 h-4 mr-2" /> My Profile</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/Settings')} className="cursor-pointer"><Settings className="w-4 h-4 mr-2" /> Settings</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/PrivacySettings')} className="cursor-pointer"><Shield className="w-4 h-4 mr-2" /> Privacy & Security</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-500"><LogOut className="w-4 h-4 mr-2" /> Log Out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          }
        </div>
      </aside>

      {/* Collapsed-sidebar section flyout (Administration) */}
      {collapsed && (() => {
        const group = navItems.find(i => i.group);
        if (!group) return null;
        const isOpen = collapsedGroup === group.label;
        return (
          <>
            {isOpen &&
            <div className="hidden sm:block fixed inset-0 z-30 bg-black/5" onClick={() => setCollapsedGroup(null)} />
            }
            <aside
              className={`hidden sm:flex fixed z-40 w-56 flex-col rounded-xl shadow-xl transition-all duration-200 ${isOpen ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0 pointer-events-none'}`}
              style={{ left: 72, top: flyoutAnchor.top, maxHeight: 'min(70vh, 440px)', background: sidebarBg, border: sidebarBorder }}
            >
              {/* Pucker point, level with the icon that opened the popup */}
              <span
                className="absolute w-3 h-3 rotate-45 rounded-[2px]"
                style={{ left: -7, top: Math.max(10, flyoutAnchor.pointer - 6), background: sidebarBg, borderLeft: sidebarBorder, borderBottom: sidebarBorder }}
              />
              <div className="px-3.5 pt-2.5 pb-1.5 flex-shrink-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider truncate" style={{ color: 'hsl(var(--muted-foreground))' }}>
                  {group.label}
                </p>
              </div>
              <nav className="px-1.5 pb-1.5 space-y-0.5 overflow-y-auto">
                {group.children?.map(child => {
                  const ChildIcon = child.icon;
                  const childActive = location.pathname === child.path.split('?')[0];
                  return (
                    <Link
                      key={child.path}
                      to={child.path}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${childActive ? 'bg-[#0202ff] text-white' : ''}`}
                      style={{ color: childActive ? undefined : 'hsl(var(--sidebar-foreground))' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'hsl(var(--muted))'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = ''; }}
                    >
                      <ChildIcon className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">{child.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </aside>
          </>
        );
      })()}

      {/* Mobile Header */}
      <header
        className="sm:hidden fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-4 h-14"
        style={{ background: headerBg, borderBottom: sidebarBorder }}
      >
        <div className="flex items-center gap-2">
          {isSubPage ? (
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-1.5 p-1.5 -ml-1 rounded-lg transition-colors"
              style={{ color: 'hsl(var(--muted-foreground))' }}
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="text-sm font-medium">Back</span>
            </button>
          ) : (
            <>
              <button
                onClick={() => navigate('/')}
                className="flex items-center gap-2 rounded-lg transition-opacity hover:opacity-80"
                title="Home"
              >
                <img
                  src={isDark ? "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/329f40d48_Untitleddesign.png" : "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/5761758bf_CuriosityLegLogo.png"}
                  alt="Curiosity Led"
                  className="w-7 h-7 object-contain" />
                <span className="text-sm font-bold" style={{ color: 'hsl(var(--foreground))' }}>Curiosity Led</span>
              </button>
            </>
          )}
        </div>
        <div className="flex items-center gap-1">
          <ClientSwitcher />
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg transition-colors"
            style={{ color: 'hsl(var(--muted-foreground))' }}
            title={isDark ? 'Light mode' : 'Dark mode'}
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg transition-colors"
            style={{ color: 'hsl(var(--muted-foreground))' }}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Menu */}
      {mobileOpen &&
      <div className="sm:hidden fixed inset-0 z-20 bg-black/60" onClick={() => setMobileOpen(false)}>
          <div
            className="absolute top-14 left-0 right-0 shadow-lg p-4"
            style={{ background: headerBg, borderBottom: sidebarBorder }}
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="space-y-1">
              {navItems.map((item) => <NavItem key={item.path || item.label} item={item} />)}
            </nav>
            <div className="pt-3 mt-3" style={{ borderTop: sidebarBorder }}>
              <button onClick={handleLogout} className="flex items-center gap-2 text-sm px-3 py-2" style={{ color: 'hsl(var(--muted-foreground))' }}>
                <LogOut className="w-4 h-4" /> Log out
              </button>
            </div>
          </div>
        </div>
      }

      {/* Main content */}
      <main className={`flex-1 min-w-0 overflow-hidden ${collapsed ? 'sm:ml-16' : 'sm:ml-64'} pt-14 sm:pt-0 min-h-screen transition-all duration-200`}>
        {/* Proxy banner — an admin must always be able to step out of a proxy session */}
        <FullAuthProvider>
          <ImpersonationBanner />
        </FullAuthProvider>
        <ErrorBoundary><ClientSelectionGate key={tenantKey}>{children}</ClientSelectionGate></ErrorBoundary>
        <FirstLoginLinker />
      </main>

      {/* Floating Atreus Button — draggable, always accessible (hidden in the Design Lab) */}
      {!showAtreus && !inDesignLab &&
      <DraggableAtreusButton
        visible={!showAtreus && !inDesignLab}
        onClick={() => { clearPending(); openAtreusDefault(); }}
      />
      }

      {/* Atreus Coach Panel — wrapped in full AuthProvider so AtreusCoach's useAuth works */}
      {showAtreus &&
      <FullAuthProvider>
          <AtreusCoach
          context={{ ...atreusContext, ...(pendingContext || {}) }}
          isMinimized={false}
          learningModuleMode={!!pendingContext?.learning_module_mode}
          moduleData={pendingContext?.module_data || null}
          onMinimize={closeAtreus}
          onClose={closeAtreus}
          draftMessage={draftMessage} />
        
        </FullAuthProvider>
      }
    </div>
    </SidebarContext.Provider>);

}

export default function MVPLayout({ children }) {
  return (
    <ClientProvider>
      <AtreusProvider>
        <MVPLayoutInner>{children}</MVPLayoutInner>
      </AtreusProvider>
    </ClientProvider>
  );
}