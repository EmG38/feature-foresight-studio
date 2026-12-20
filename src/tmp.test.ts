import { it } from "vitest"; import { scenarioData } from "./lib/crew-match/scenarios";
it("x",()=>{ for (const s of ["normal","someFilled"] as const) console.log(s, scenarioData(s).pending.map(p=>`${p.role} ${p.filled}/${p.quota} applied ${p.candidates.length}`).join("; ")); });
