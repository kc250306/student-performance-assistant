// Sanity checks for the analysis engine against the bundled dataset.
import fs from "node:fs";
import assert from "node:assert/strict";
import { analyzeAll, classSummary, slopeOf } from "../src/lib/analysis.ts";

const raw = JSON.parse(fs.readFileSync(new URL("../src/data/dataset.json", import.meta.url), "utf8"));
const ds = { source: "bundled", ...raw };
const all = analyzeAll(ds);
assert.equal(all.length, 50, "all 50 students analysed");
assert.equal(slopeOf([40, 45, 50, 55]), 5);

const byProfile = (p: string) => all.filter((a) => a.student.profile === p);
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
assert.ok(byProfile("improving").every((a) => a.overallTrend === "improving"), "improving students detected");
assert.ok(byProfile("declining").every((a) => a.overallTrend === "declining"), "declining students detected");
assert.ok(byProfile("needs_support").every((a) => a.risk.level === "high"), "support students flagged high risk");
assert.ok(byProfile("low_attendance").every((a) => a.risk.flags.some((f) => f.code.startsWith("attendance"))), "attendance flags");
assert.ok(avg(byProfile("high_performer").map((a) => a.overall)) > 75, "high performers > 75");
// Mixed students: the weakest subject differs between students (brief's Student A vs B)
const weakest = new Set(byProfile("mixed").map((a) => a.weakest.subject));
assert.ok(weakest.size >= 3, "different weak subjects for mixed students");

const c = classSummary(all);
console.log("class", { overall: c.overall, risk: c.risk, improving: c.improving.length, declining: c.declining.length, lowAtt: c.lowAttendance.length, support: c.additionalSupport.length });
const s = all[30];
console.log(s.student.name, s.overall, s.overallTrend, s.risk.level, s.keyObservation);
console.log(s.progressSummary);
console.log(s.risk.flags.slice(0, 4).map((f) => f.message));
console.log("All analysis checks passed");

// Rule-based recommendations: different students get different priorities, plans fit the time budget.
const { rulesInsights } = await import("../src/lib/ai/rules.ts");
const mixed = byProfile("mixed");
const tops = new Set(mixed.map((a) => rulesInsights(a, 8).recommendations[0].subject));
assert.ok(tops.size >= 3, "mixed students get different top priorities");
for (const a of all) {
  for (const h of [3, 8, 15]) {
    const ins = rulesInsights(a, h);
    const total = ins.studyPlan.reduce((x, s) => x + s.minutes, 0);
    assert.ok(total <= h * 60 + 60, `${a.student.id} plan ${total} min fits ${h} h (+1 h tolerance)`);
    for (const g of ins.learningGaps) for (const t of g.topics) assert.ok(a.subjects.find((s) => s.subject === g.subject)?.topics.some((x) => x.topic === t), "gap topics exist in data");
  }
}
const ex = rulesInsights(all.find((a) => a.student.id === "STU045")!, 8);
console.log(ex.studyPlan.map((s) => `${s.day.slice(0, 3)} ${s.subject} ${s.minutes}`).join(" | "));
console.log("Rule-based recommendation checks passed");
