import React, { useState } from "react";
import { Zap, Settings as SettingsIcon } from "lucide-react";
import { motion } from "framer-motion";

import CheckInHistory from "./oneonone/CheckInHistory";
import CheckInSetupTab from "./CheckInSetupTab";

const HR_ADMIN_ROLES = ["Admin Level 1", "Admin Level 2", "Super Administrator", "Partner Business Administrator", "Platform Admin"];

export default function OneOnOnesTab({ user, initialTab }) {
  const userRole = user?.app_role || user?.data?.app_role || user?.role || "";
  const isHRAdmin = HR_ADMIN_ROLES.includes(userRole);
  const SUB_TAB_IDS = ["checkin", "setup"];
  const [activeTab, setActiveTab] = useState(
    SUB_TAB_IDS.includes(initialTab) ? initialTab : "checkin"
  );

  const SUB_TABS = [
    { id: "checkin", label: "Check-In", icon: Zap },
    ...(isHRAdmin ? [{ id: "setup", label: "Check-In Settings", icon: SettingsIcon }] : []),
  ];

  return (
    <div className="space-y-4">
      {/* Sub-tab navigation */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit overflow-x-auto">
        {SUB_TABS.map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 text-xs font-medium py-2 px-3 rounded-lg transition-all whitespace-nowrap ${active ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        {activeTab === "checkin" && (
          <CheckInHistory user={user} />
        )}
        {activeTab === "setup" && isHRAdmin && (
          <CheckInSetupTab user={user} />
        )}
      </motion.div>
    </div>
  );
}