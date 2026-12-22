/** The one event this prototype shows. */
export const EVENT_NAME = "Summer Sound Festival 2026";
export const EVENT_TABS = [
  "Basic Info",
  "Roles",
  "Zones",
  "Requirements & Comments",
  "Applicants",
  "Payroll",
  "Timesheet",
  "Reports",
  "Evaluations",
  "Heatmaps",
] as const;
export type EventTab = (typeof EVENT_TABS)[number];
