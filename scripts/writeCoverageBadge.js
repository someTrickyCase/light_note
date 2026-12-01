import fs from "node:fs";
import process from "node:process";
import { badgeOf } from "./coverageBadge.js";

const [summaryPath, badgePath] = process.argv.slice(2);
const summary = JSON.parse(fs.readFileSync(summaryPath, "utf8"));
const badge = badgeOf(summary);
fs.writeFileSync(badgePath, `${JSON.stringify(badge)}\n`);
console.log(`coverage badge: ${badge.message}`);
