import React from "react";
import { motion } from "framer-motion";

import CheckInSetupTab from "./CheckInSetupTab";

const HR_ADMIN_ROLES = ["Admin Level 1", "Admin Level 2", "Super Administrator", "Partner Business Administrator", "Platform Admin"];

/**
 * Check-ins in Performance Manager are configuration only — the daily check-in
 * itself is completed from Perform, so this section holds Check-In Settings.
 */
export default function OneOnOnesTab({ user }) {
  const userRole = user?.app_role || user?.data?.app_role || user?.role || "";
  const isHRAdmin = HR_ADMIN_ROLES.includes(userRole);

  if (!isHRAdmin) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
      <CheckInSetupTab user={user} />
    </motion.div>
  );
}