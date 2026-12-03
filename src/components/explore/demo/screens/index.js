import IntroScreen from "@/components/explore/demo/screens/IntroScreen";
import TodayScreen from "@/components/explore/demo/screens/TodayScreen";
import CheckInScreen from "@/components/explore/demo/screens/CheckInScreen";
import PerformScreen from "@/components/explore/demo/screens/PerformScreen";
import ReviewScreen from "@/components/explore/demo/screens/ReviewScreen";
import DevelopScreen from "@/components/explore/demo/screens/DevelopScreen";
import PracticeScreen from "@/components/explore/demo/screens/PracticeScreen";
import RecognitionScreen from "@/components/explore/demo/screens/RecognitionScreen";
import InsightsScreen from "@/components/explore/demo/screens/InsightsScreen";
import HubScreen from "@/components/explore/demo/screens/HubScreen";
import ReportsScreen from "@/components/explore/demo/screens/ReportsScreen";
import TeamsMobileScreen from "@/components/explore/demo/screens/TeamsMobileScreen";
import IcCheckInScreen from "@/components/explore/demo/screens/IcCheckInScreen";
import ActTransition from "@/components/explore/demo/screens/ActTransition";

/**
 * Each screen carries the app nav item it belongs under and which ground it
 * sits on, so the frame around it is the same frame the real page has.
 *
 *   bare     a chapter card between acts: no app chrome at all
 *   chrome   false for the frontline worker's phone, which is not in the app
 */
export const SCREENS = {
  intro: { component: IntroScreen, chrome: false },
  today: { component: TodayScreen, nav: "Lead", canvas: "lead" },
  checkin: { component: CheckInScreen, nav: "Lead", canvas: "lead" },
  perform: { component: PerformScreen, nav: "Perform", canvas: "lead" },
  review: { component: ReviewScreen, nav: "Perform", canvas: "lead" },
  insights: { component: InsightsScreen, nav: "Perform", canvas: "lead" },
  hub: { component: HubScreen, nav: "Perform", canvas: "lead" },
  reports: { component: ReportsScreen, nav: "Perform", canvas: "lead" },
  develop: { component: DevelopScreen, nav: "Develop", canvas: "pf" },
  practice: { component: PracticeScreen, nav: "Develop", canvas: "pf" },
  recognition: { component: RecognitionScreen, nav: "Develop", canvas: "pf" },
  teamsMobile: { component: TeamsMobileScreen, chrome: false },
  icCheckIn: { component: IcCheckInScreen, chrome: false },
  act: { component: ActTransition, bare: true },
};