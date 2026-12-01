// ConfidenceDashboard — backward-compat alias for DiagnosisResultDashboard
// Extracted from App.jsx (UI/UX Enhancement Plan refactor)

import React from "react";
import DiagnosisResultDashboard from "./DiagnosisResultDashboard.jsx";

/**
 * @param {Object} props - Same as DiagnosisResultDashboard
 */
export default function ConfidenceDashboard(props) {
  return <DiagnosisResultDashboard {...props} />;
}