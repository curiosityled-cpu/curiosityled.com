import TodayScreen from "@/components/explore/demo/screens/TodayScreen";
import CheckInScreen from "@/components/explore/demo/screens/CheckInScreen";
import PerformScreen from "@/components/explore/demo/screens/PerformScreen";
import ReviewScreen from "@/components/explore/demo/screens/ReviewScreen";
import DevelopScreen from "@/components/explore/demo/screens/DevelopScreen";
import PracticeScreen from "@/components/explore/demo/screens/PracticeScreen";
import RecognitionScreen from "@/components/explore/demo/screens/RecognitionScreen";
import InsightsScreen from "@/components/explore/demo/screens/InsightsScreen";

/**
 * Each screen carries the app nav item it belongs under and which ground it
 * sits on (the Lead canvas or the Practice canvas), so the frame around it is
 * the same frame the real page has.
 */
export const SCREENS = {
  today: { component: TodayScreen, nav: "Lead", canvas: "lead" },
  checkin: { component: CheckInScreen, nav: "Lead", canvas: "lead" },
  perform: { component: PerformScreen, nav: "Perform", canvas: "lead" },
  review: { component: ReviewScreen, nav: "Perform", canvas: "lead" },
  insights: { component: InsightsScreen, nav: "Perform", canvas: "lead" },
  develop: { component: DevelopScreen, nav: "Develop", canvas: "pf" },
  practice: { component: PracticeScreen, nav: "Develop", canvas: "pf" },
  recognition: { component: RecognitionScreen, nav: "Develop", canvas: "pf" },
};