import './App.css'
import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "sonner"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import VisualEditAgent from '@/lib/VisualEditAgent'
import NavigationTracker from '@/lib/NavigationTracker'
import { pagesConfig } from './pages.config'
import { BrowserRouter as Router, Route, Routes, Navigate, useNavigate, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { ThemeProvider } from '@/lib/ThemeContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
// MVP Role-Based Pages
import MVPLayout, { getMVPRole } from '@/components/mvp/MVPLayout';
import LandingPage from './pages/LandingPage';
import LandingBPO from './pages/LandingBPO';
import LandingHealthcare from './pages/LandingHealthcare';
import LandingCoaching from './pages/LandingCoaching';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Unsubscribe from './pages/Unsubscribe';
import TermsOfService from './pages/TermsOfService';
import OfferPage from './pages/OfferPage';
import BpoOfferPage from './pages/BpoOfferPage';
import AboutPage from './pages/AboutPage';
import ComparePage from './pages/ComparePage';
import RadarLabelSample from './pages/RadarLabelSample';
import DiagnosticAnalytics from './pages/DiagnosticAnalytics';
import MyLeadership from './pages/MyLeadership';
import MyDevelopment from './pages/MyDevelopment';
import JourneyDetail from './pages/JourneyDetail';
import CoursePlayer from './pages/CoursePlayer';
import SignalPlayer from './pages/SignalPlayer';
import MyGoalsMVP from './pages/MyGoalsMVP';
import ReportBuilderMVP from './pages/ReportBuilderMVP';
import ExperienceOverview from './pages/ExperienceOverview';
import ManagerDetail from './pages/ManagerDetail';
import CoachWorkspace from './pages/CoachWorkspace';
import ConsultantWorkspace from './pages/ConsultantWorkspace';
import RequestSubmit from './pages/RequestSubmit';
import TalentManager from './pages/TalentManager';
import SuccessionWorkspace from './pages/SuccessionWorkspace';
import TestLanding from './pages/TestLanding';
import ICWebCheckIn from './pages/ICWebCheckIn';
import FlatBridgeHandoff from './pages/FlatBridgeHandoff';
import VerifyCertificate from './pages/VerifyCertificate';
import SuccessionTemplateGuide from './pages/SuccessionTemplateGuide';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import BlogManager from './pages/BlogManager';
import GrowthStrategyBrief from './pages/GrowthStrategyBrief';
import Pricing from './pages/Pricing';
import Explore from './pages/Explore';
import FirstYearJourneys from './pages/FirstYearJourneys';
import TenantCleanup from './pages/TenantCleanup';
import DemoConsole from './pages/DemoConsole';
import LivingJourneyPreview from './pages/LivingJourneyPreview';
import LivingJourneyBlueprints from './pages/LivingJourneyBlueprints';


import LeadershipIntelligenceHub from './pages/LeadershipIntelligenceHub';
import LihSetup from './pages/LihSetup';
import CoachingWorkspace from './pages/CoachingWorkspace';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Notifications from './pages/Notifications';
import AdminDataRestore from './pages/AdminDataRestore';
import PendingRole from './pages/PendingRole';
import SeedLinkedInCourses from './pages/SeedLinkedInCourses';
import OrgBusinessGoals from './pages/OrgBusinessGoals';
import PerformanceManager from './pages/PerformanceManager';
import TeamsIntegration from './pages/TeamsIntegration';
import HelpCenter from './pages/HelpCenter';
import IntegrationLibrary from './pages/IntegrationLibrary';
import HomebaseIntegration from './pages/HomebaseIntegration';
import HelpRequestDetail from './pages/HelpRequestDetail';
import SupportInbox from './pages/SupportInbox';
import SupportHub from './pages/SupportHub';
import Reviews from './pages/Reviews';
import MyPerformance from './pages/MyPerformance';
import ComplianceHub from './pages/ComplianceHub';
import ComplianceScope from './pages/ComplianceScope';
import ComplianceControls from './pages/ComplianceControls';
import ComplianceAccessReview from './pages/ComplianceAccessReview';
import CompliancePolicies from './pages/CompliancePolicies';
import ComplianceEvidence from './pages/ComplianceEvidence';
import ComplianceRisks from './pages/ComplianceRisks';
import ComplianceGaps from './pages/ComplianceGaps';
import ComplianceSoa from './pages/ComplianceSoa';
import ComplianceAudit from './pages/ComplianceAudit';
import CompliancePackage from './pages/CompliancePackage';

import ManagerToday from './pages/ManagerToday';
import ManagerPatterns from './pages/ManagerPatterns';
import ManagerGrowth from './pages/ManagerGrowth';
import Perform from './pages/Perform';
import ManagerAtreus from './pages/ManagerAtreus';
import OneOnOneHub from './pages/OneOnOneHub';
import DelegationPlanner from './pages/DelegationPlanner';

import DecisionJournalPage from './pages/DecisionJournalPage';
import DecisionQualityAnalytics from './pages/DecisionQualityAnalytics';
import Insights from './pages/Insights';
import ReportBuilder from './pages/ReportBuilder';
import { ContextProviders } from '@/components/contexts/ContextProviders';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import OAuthConsent from './pages/OAuthConsent';
import ModuleRoute from '@/components/modules/ModuleRoute';
import ProtectedRoute from '@/components/ProtectedRoute';
import RedirectToLogin from '@/components/RedirectToLogin';
import PlatformAdminOnly from '@/components/PlatformAdminOnly';

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, isAuthenticated, user } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Redirect root based on MVP role
  const mvpRole = getMVPRole(user?.app_role || user?.data?.app_role || user?.role || 'user');

  // Helper: wrap a page component for MVP users (needs FullAuthProvider for legacy pages)
  const MVPPage = ({ children }) => (
    <MVPLayout>
      <ContextProviders>{children}</ContextProviders>
    </MVPLayout>
  );

  // Render the main app
  return (
    <Routes>
      {/* Auth routes — public, no auth required */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/oauth/consent" element={<OAuthConsent />} />

      {/* Public landing pages — no auth required */}
      <Route path="/" element={
        !isAuthenticated ? (
          <LandingPage />
        ) : !mvpRole ? (
          <LandingPage />
        ) : (user?.app_role || user?.data?.app_role || user?.role) === 'Consultant' ? (
          <Navigate to="/experience-workspace" replace />
        ) : (user?.app_role || user?.data?.app_role || user?.role) === 'Leadership Coach' ? (
          <Navigate to="/coaching-workspace" replace />
        ) : mvpRole === 'buyer' ? (
          <Navigate to="/today" replace />
        ) : mvpRole === 'analyst' ? (
          <Navigate to="/Insights?tab=org" replace />
        ) : mvpRole === 'executive' ? (
          <Navigate to="/Insights?tab=org" replace />
        ) : mvpRole === 'hrbp' ? (
          <Navigate to="/Insights?tab=org" replace />
        ) : (
          <MVPLayout><ManagerToday /></MVPLayout>
        )
      } />

      {/* Public landing page — no auth required */}
      <Route path="/LandingPage" element={<LandingPage />} />
      <Route path="/bpo" element={<LandingBPO />} />
      <Route path="/healthcare" element={<LandingHealthcare />} />
      <Route path="/coaching" element={<LandingCoaching />} />
      <Route path="/diagnostic" element={<OfferPage />} />
      <Route path="/bpo-diagnostic" element={<BpoOfferPage />} />
      <Route path="/radar-label-sample" element={<RadarLabelSample />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/compare" element={<ComparePage />} />
      <Route path="/testlanding" element={<TestLanding />} />

      {/* Public IC web check-in — token-gated, not indexed, no login required */}
      <Route path="/ic-checkin" element={<ICWebCheckIn />} />

      {/* Public certificate verification — no login required */}
      <Route path="/verify-certificate" element={<VerifyCertificate />} />

      {/* Public succession planning article with workbook lead capture — no login required */}
      <Route path="/succession-planning-template" element={<SuccessionTemplateGuide />} />

      {/* Public share-ready summary for Go Flat Bridge — no login required */}
      <Route path="/flat-bridge-handoff" element={<FlatBridgeHandoff />} />

      {/* Public Journal — no login required so the nav link works for visitors */}
      <Route path="/blog" element={<Blog />} />
      <Route path="/blog/:slug" element={<BlogPost />} />

      {/* Public email unsubscribe — token-gated, no login required */}
      <Route path="/unsubscribe" element={<Unsubscribe />} />

      {/* Public pricing and packaging — no login required */}
      <Route path="/pricing" element={<Pricing />} />

      {/* Public interactive demo — self-contained, never touches app data */}
      <Route path="/explore" element={<Explore />} />

      {/* Public first-year journey maps — three industry-specific demo maps */}
      <Route path="/first-year" element={<FirstYearJourneys />} />


      {/* Protected app routes — auth required, unauthenticated users redirect to /login */}
      <Route element={<ProtectedRoute unauthenticatedElement={<RedirectToLogin />} />}>
      {/* Redirect old ExperienceManagement URL to new DevelopmentManager */}
      <Route path="/ExperienceManagement" element={<Navigate to="/DevelopmentManager" replace />} />

      {/* Retired legacy pages — redirect to their new homes */}
      <Route path="/Development" element={<Navigate to="/DevelopmentManager" replace />} />
      <Route path="/CareerPathCreator" element={<Navigate to="/talent-manager" replace />} />

      {/* CommandCenter retired — redirect to Development Manager */}
      <Route path="/CommandCenter" element={<Navigate to="/DevelopmentManager" replace />} />

      {/* Legacy Dashboard — redirect manager-role users to /today */}
      <Route path="/Dashboard" element={
        mvpRole === 'manager' 
          ? <Navigate to="/today" replace />
          : <LayoutWrapper currentPageName="Dashboard"><Pages.Dashboard /></LayoutWrapper>
      } />

      {/* New manager nav routes (Phase 1) */}
      <Route path="/today" element={<MVPLayout><ManagerToday /></MVPLayout>} />
      <Route path="/portfolio" element={<Navigate to="/Insights" replace />} />
      <Route path="/patterns" element={<Navigate to="/today" replace />} />
      <Route path="/growth" element={<Navigate to="/practice" replace />} />
      <Route path="/team" element={<MVPLayout><Perform /></MVPLayout>} />
      <Route path="/atreus-guide" element={<MVPLayout><ManagerAtreus /></MVPLayout>} />
      <Route path="/practice" element={<Navigate to="/my-development" replace />} />
      <Route path="/one-on-ones" element={<MVPLayout><OneOnOneHub /></MVPLayout>} />
      <Route path="/delegation-planner" element={<MVPLayout><DelegationPlanner /></MVPLayout>} />
      <Route path="/decision-journal" element={<MVPLayout><DecisionJournalPage /></MVPLayout>} />
      <Route path="/decision-analytics" element={<MVPLayout><ModuleRoute moduleKey="cross_team_analytics"><DecisionQualityAnalytics /></ModuleRoute></MVPLayout>} />

      <Route path="/you" element={<Navigate to="/Profile" replace />} />

      {/* MVP-specific routes */}
      <Route path="/my-leadership" element={<MVPLayout><ManagerToday /></MVPLayout>} />
      <Route path="/coaching-workspace" element={<MVPLayout><CoachingWorkspace /></MVPLayout>} />
      <Route path="/experience-workspace" element={<Navigate to="/coaching-workspace" replace />} />
      <Route path="/coach-workspace" element={<MVPLayout><CoachWorkspace /></MVPLayout>} />
      <Route path="/consultant-workspace" element={<MVPLayout><ConsultantWorkspace /></MVPLayout>} />
      <Route path="/request-submit" element={<MVPLayout><RequestSubmit /></MVPLayout>} />
      <Route path="/request-triage" element={<Navigate to="/DevelopmentManager" replace />} />
      <Route path="/talent-manager" element={<MVPLayout><ModuleRoute moduleKey="talent"><ContextProviders><TalentManager /></ContextProviders></ModuleRoute></MVPLayout>} />
      <Route path="/succession" element={<MVPLayout><ModuleRoute moduleKey="talent"><ContextProviders><SuccessionWorkspace /></ContextProviders></ModuleRoute></MVPLayout>} />
      <Route path="/assessment-manager" element={<Navigate to="/DevelopmentManager?tab=signals" replace />} />
      <Route path="/assessment-library" element={<Navigate to="/DevelopmentManager?tab=signals" replace />} />

      {/* Retired assessment routes — redirect to Signals tab in Development Manager */}
      <Route path="/Assessments" element={mvpRole === 'manager' ? <Navigate to="/practice" replace /> : <Navigate to="/DevelopmentManager?tab=signals" replace />} />
      <Route path="/AssessmentDetails" element={<Navigate to="/DevelopmentManager?tab=signals" replace />} />
      <Route path="/AssessmentResults" element={<Navigate to="/practice" replace />} />
      <Route path="/AssessmentAnalyticsDashboard" element={<Navigate to="/DevelopmentManager?tab=signals" replace />} />
      <Route path="/CustomAssessmentBuilder" element={<Navigate to="/DevelopmentManager?tab=signals" replace />} />
      <Route path="/my-development" element={<MVPLayout><MyDevelopment /></MVPLayout>} />
      <Route path="/journey/:journeyId" element={<MVPLayout><JourneyDetail /></MVPLayout>} />
      <Route path="/course/:courseId" element={<MVPLayout><CoursePlayer /></MVPLayout>} />
      <Route path="/course/:courseId/:lessonId" element={<MVPLayout><CoursePlayer /></MVPLayout>} />
      <Route path="/signal/:id" element={<MVPPage><SignalPlayer /></MVPPage>} />
      <Route path="/experience-overview" element={<MVPLayout><ExperienceOverview /></MVPLayout>} />
      <Route path="/report-builder-mvp" element={<MVPPage><ReportBuilderMVP /></MVPPage>} />
      <Route path="/manager-detail/:id" element={<MVPLayout><ManagerDetail /></MVPLayout>} />

      {/* Shared pages — MVP users get MVPLayout, others get legacy LayoutWrapper */}
      <Route path="/Insights" element={mvpRole ? <MVPPage><Insights /></MVPPage> : <LayoutWrapper currentPageName="Insights"><Insights /></LayoutWrapper>} />
      <Route path="/ReportBuilder" element={mvpRole ? <MVPPage><ReportBuilder /></MVPPage> : <LayoutWrapper currentPageName="ReportBuilder"><ReportBuilder /></LayoutWrapper>} />
      <Route path="/intelligence/setup" element={<MVPLayout><LihSetup /></MVPLayout>} />
      <Route path="/Profile" element={mvpRole ? <MVPPage><Profile /></MVPPage> : <LayoutWrapper currentPageName="Profile"><Profile /></LayoutWrapper>} />
      <Route path="/Settings" element={mvpRole ? <MVPPage><Settings /></MVPPage> : <LayoutWrapper currentPageName="Settings"><Settings /></LayoutWrapper>} />
      <Route path="/Notifications" element={mvpRole ? <MVPPage><Notifications /></MVPPage> : <LayoutWrapper currentPageName="Notifications"><Notifications /></LayoutWrapper>} />
      <Route path="/PrivacySettings" element={<Navigate to="/Settings" replace />} />
      <Route path="/AdminDataRestore" element={<AdminDataRestore />} />
      <Route path="/DiagnosticAnalytics" element={mvpRole ? <MVPPage><DiagnosticAnalytics /></MVPPage> : <LayoutWrapper currentPageName="DiagnosticAnalytics"><DiagnosticAnalytics /></LayoutWrapper>} />
      <Route path="/SeedLinkedInCourses" element={<SeedLinkedInCourses />} />
      <Route path="/OrgBusinessGoals" element={mvpRole ? <MVPPage><OrgBusinessGoals /></MVPPage> : <LayoutWrapper currentPageName="OrgBusinessGoals"><OrgBusinessGoals /></LayoutWrapper>} />
      <Route path="/GoalManager" element={<Navigate to="/PerformanceManager" replace />} />
      <Route path="/PerformanceManager" element={
        (user?.app_role || user?.data?.app_role || user?.role) === 'Consultant'
          ? <Navigate to="/experience-workspace" replace />
          : (user?.app_role || user?.data?.app_role || user?.role) === 'Leadership Coach'
            ? <Navigate to="/coaching-workspace" replace />
            : mvpRole ? <MVPPage><PerformanceManager /></MVPPage> : <LayoutWrapper currentPageName="PerformanceManager"><PerformanceManager /></LayoutWrapper>
      } />
      <Route path="/reviews" element={<MVPLayout><ModuleRoute moduleKey="reviews"><Reviews /></ModuleRoute></MVPLayout>} />
      {/* Journal administration — Platform Admin only (public reading routes are declared above) */}
      <Route path="/BlogManager" element={<PlatformAdminOnly><MVPPage><BlogManager /></MVPPage></PlatformAdminOnly>} />
      {/* Growth strategy brief — Platform Admin only */}
      <Route path="/growth-brief" element={<PlatformAdminOnly><MVPPage><GrowthStrategyBrief /></MVPPage></PlatformAdminOnly>} />
      {/* Tenant rollout console — Platform Admin only */}
      <Route path="/TenantCleanup" element={<PlatformAdminOnly><MVPPage><TenantCleanup /></MVPPage></PlatformAdminOnly>} />
      {/* Demonstration console — Platform Admin only */}
      <Route path="/demo-console" element={<PlatformAdminOnly><MVPPage><DemoConsole /></MVPPage></PlatformAdminOnly>} />
      {/* Living Journey Design Lab — isolated P1B prototype, Platform Admin only.
          Every chapter is its own directly linkable URL under the lab route. */}
      <Route path="/living-journey-preview" element={
        <PlatformAdminOnly>
          <MVPLayout><LivingJourneyPreview /></MVPLayout>
        </PlatformAdminOnly>
      } />
      <Route path="/living-journey-preview/blueprints" element={
        <PlatformAdminOnly>
          <MVPLayout><LivingJourneyBlueprints /></MVPLayout>
        </PlatformAdminOnly>
      } />
      <Route path="/living-journey-preview/:chapterKey" element={
        <PlatformAdminOnly>
          <MVPLayout><LivingJourneyPreview /></MVPLayout>
        </PlatformAdminOnly>
      } />
      <Route path="/living-journey-preview/:chapterKey/:missionKey" element={
        <PlatformAdminOnly>
          <MVPLayout><LivingJourneyPreview /></MVPLayout>
        </PlatformAdminOnly>
      } />
      <Route path="/teams-integration" element={<PlatformAdminOnly><MVPPage><TeamsIntegration /></MVPPage></PlatformAdminOnly>} />
      <Route path="/integrations" element={<MVPPage><IntegrationLibrary /></MVPPage>} />
      <Route path="/integrations/homebase" element={<MVPPage><HomebaseIntegration /></MVPPage>} />
      <Route path="/help" element={<MVPPage><HelpCenter /></MVPPage>} />
      <Route path="/help/request/:id" element={<MVPPage><HelpRequestDetail /></MVPPage>} />
      <Route path="/support-inbox" element={<PlatformAdminOnly><MVPPage><SupportInbox /></MVPPage></PlatformAdminOnly>} />
      <Route path="/support-hub" element={<PlatformAdminOnly><MVPPage><SupportHub /></MVPPage></PlatformAdminOnly>} />
      <Route path="/my-performance" element={<MVPPage><MyPerformance /></MVPPage>} />
      <Route path="/compliance" element={<MVPLayout><ComplianceHub /></MVPLayout>} />
      <Route path="/compliance/scope" element={<MVPLayout><ComplianceScope /></MVPLayout>} />
      <Route path="/compliance/controls" element={<MVPLayout><ComplianceControls /></MVPLayout>} />
      <Route path="/compliance/access-review" element={<MVPLayout><ComplianceAccessReview /></MVPLayout>} />
      <Route path="/compliance/policies" element={<MVPLayout><CompliancePolicies /></MVPLayout>} />
      <Route path="/compliance/evidence" element={<MVPLayout><ComplianceEvidence /></MVPLayout>} />
      <Route path="/compliance/risks" element={<MVPLayout><ComplianceRisks /></MVPLayout>} />
      <Route path="/compliance/gaps" element={<MVPLayout><ComplianceGaps /></MVPLayout>} />
      <Route path="/compliance/soa" element={<MVPLayout><ComplianceSoa /></MVPLayout>} />
      <Route path="/compliance/audit" element={<MVPLayout><ComplianceAudit /></MVPLayout>} />
      <Route path="/compliance/package" element={<MVPLayout><CompliancePackage /></MVPLayout>} />
      <Route path="/my-goals" element={<Navigate to="/my-performance" replace />} />
      {/* Check-ins now live in Perform's Check-In History — the old routes land there. */}
      <Route path="/my-checkins" element={<Navigate to="/team?scope=checkins" replace />} />
      <Route path="/my-rhythm" element={<Navigate to="/team?scope=checkins" replace />} />
      <Route path="/teams-settings" element={<Navigate to="/Settings" replace />} />
      {/* Redirect /Performance to My Goals */}
      <Route path="/Performance" element={<Navigate to="/my-goals" replace />} />

      {/* All other legacy pages — MVP users still get MVPLayout shell */}
      {Object.entries(Pages).map(([path, Page]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={
            mvpRole ? (
              <MVPPage><Page /></MVPPage>
            ) : (
              <LayoutWrapper currentPageName={path}>
                <Page />
              </LayoutWrapper>
            )
          }
        />
      ))}
      <Route path="*" element={<PageNotFound />} />
      </Route>
    </Routes>
  );
};


function App() {

  return (
    <ThemeProvider>
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <NavigationTracker />
          <AuthenticatedApp />
        </Router>
        <Toaster />
        <SonnerToaster position="top-right" />
        <VisualEditAgent />
      </QueryClientProvider>
    </AuthProvider>
    </ThemeProvider>
  )
}

export default App