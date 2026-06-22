// ─────────────────────────────────────────────────────────────
// NEXPLORE SIGNAL DASHBOARD — CONFIG
// Only edit this file. Everything else works automatically.
// ─────────────────────────────────────────────────────────────

const config = {

  // Your Google Sheet ID (from the URL)
  // URL: https://docs.google.com/spreadsheets/d/THIS_PART/edit
  // The sheet must be set to "Anyone with the link can view"
  SHEET_ID: "1tXHhYhMDOIwEu8E-7d1cGpRHq1rwqoaHrQz9OoNNKY0",

  // Tab name in your Google Sheet (must match exactly)
  SHEET_NAME: "Signal Log",

  // Dashboard title shown in the header
  TITLE: "Nexplore Signal Monitor",

  // States you're monitoring
  STATES: ["OH", "IL", "PA"],

  // How many days of signals to show by default
  DEFAULT_DAYS: 30,

  // Auto-refresh interval in minutes (0 = no auto-refresh)
  REFRESH_MINUTES: 60,

};

export default config;
