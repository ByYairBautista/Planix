import { registerPlugin } from "@capacitor/core";

import type { PlanixAlarmsPlugin } from "./definitions";

const PlanixAlarms = registerPlugin<PlanixAlarmsPlugin>("PlanixAlarms", {
  web: () => import("./web").then((module) => new module.PlanixAlarmsWeb()),
});

export * from "./definitions";
export { PlanixAlarms };
