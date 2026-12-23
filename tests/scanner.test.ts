import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { scanRepositoryTool } from "../tools.js";

test("scanner detects TODO, FIXME and console.log", async () => {
  const folder = await mkdtemp(path.join(process.cwd(), ".rapopilot-test-"));

  try {
    await writeFile(
      path.join(folder, "sample.ts"),
      [
        "// TODO: complete this",
        "// FIXME: review this",
        'console.log("debug");',
        'const note = "TODO";'
      ].join("\n")
    );

    const result = await scanRepositoryTool.execute(
      { path: path.relative(process.cwd(), folder) },
      {} as any
    ) as any;

    assert.equal(result.status, "completed");
    assert.equal(result.scannedFiles, 1);
    assert.equal(result.totalFindings, 3);

    assert.deepEqual(
      result.findings.map((finding: any) => finding.rule).sort(),
      ["DEBUG_LOG", "FIXME", "TODO"]
    );

    assert.deepEqual(result.severityCounts, {
  HIGH: 1,
  MEDIUM: 1,
  LOW: 1
});

  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
