
import { mkdir, writeFile, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { scanRepositoryTool } from "./tools.js";
import { OmegaRuntime, ToolRegistry } from "@future-agi/omega-core";

const toolRegistry = new ToolRegistry().register(scanRepositoryTool);

const omegaRuntime = new OmegaRuntime({
  tools: toolRegistry
});

if (!omegaRuntime.tools.get("scan_repository")) {
  throw new Error("Omega tool registration failed");
}

console.log("OMEGA TOOL REGISTRATION: PASSED");
const result = await scanRepositoryTool.execute(
  { path: "." },
  {} as any
);

const reportDirectory = path.resolve("reports");
const historyDirectory = path.join(reportDirectory, "history");

await mkdir(historyDirectory, { recursive: true });

const generatedAt = new Date().toISOString();

const report = {
  project: "RapoPilot AI",
  generatedAt,
  result
};

const reportPath = path.join(reportDirectory, "scan-report.json");

await writeFile(reportPath, JSON.stringify(report, null, 2), "utf8");

const historyFile = `scan-${generatedAt.replace(/[:.]/g, "-")}.json`;
const historyPath = path.join(historyDirectory, historyFile);

await writeFile(historyPath, JSON.stringify(report, null, 2), "utf8");

// Build history index from actual saved scan reports
const files = (await readdir(historyDirectory))
  .filter(file => file.endsWith(".json") && file !== "index.json")
  .sort()
  .reverse();

const history = [];


for (const file of files) {
  const saved = JSON.parse(
    await readFile(path.join(historyDirectory, file), "utf8")
  );

  const findings = saved.result?.findings ?? [];

  const count = (level: string): number =>
    findings.filter((f: any) => String(f.severity).toUpperCase() === level).length;
  

  history.push({
    file,
    generatedAt: saved.generatedAt,
    scannedFiles: saved.result?.scannedFiles ?? 0,
    totalFindings: findings.length,
    high: count("HIGH"),
    medium: count("MEDIUM"),
    low: count("LOW")
  });
}

const indexPath = path.join(historyDirectory, "index.json");
await writeFile(indexPath, JSON.stringify(history, null, 2), "utf8");

// Verify latest report
const savedReport = JSON.parse(await readFile(reportPath, "utf8"));

const valid =
  savedReport.result.status === "completed" &&
  Number.isInteger(savedReport.result.scannedFiles) &&
  Array.isArray(savedReport.result.findings) &&
  savedReport.result.totalFindings === savedReport.result.findings.length;

console.log("SCAN RESULT:");
console.log(JSON.stringify(result, null, 2));
console.log("\nREPORT VERIFICATION:", valid ? "PASSED" : "FAILED");
console.log("LATEST REPORT:", reportPath);
console.log("HISTORY SAVED:", historyPath);
console.log("HISTORY ENTRIES:", history.length);
console.log("HISTORY INDEX:", indexPath);

if (!valid) process.exitCode = 1;
