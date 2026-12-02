import TodayScreen from "@/components/explore/demo/screens/TodayScreen";
import CheckInScreen from "@/components/explore/demo/screens/CheckInScreen";
import TeamScreen from "@/components/explore/demo/screens/TeamScreen";
import InsightsScreen from "@/components/explore/demo/screens/InsightsScreen";
import DevelopScreen from "@/components/explore/demo/screens/DevelopScreen";

export const SCREENS = {
  today: { component: TodayScreen, nav: "Lead" },
  checkin: { component: CheckInScreen, nav: "Lead" },
  team: { component: TeamScreen, nav: "Perform" },
  insights: { component: InsightsScreen, nav: "Perform" },
  develop: { component: DevelopScreen, nav: "Develop" },
};