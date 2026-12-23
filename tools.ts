
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { ToolDefinition, JsonObject } from "@future-agi/omega-core";

const ignored = new Set([
  "node_modules", ".git", "dist", "build", "coverage", ".omega"
]);

const extensions = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".py", ".java",
  ".c", ".cpp", ".cs", ".go", ".rs"
]);

type Severity = "HIGH" | "MEDIUM" | "LOW";

type Finding = {
  file: string;
  line: number;
  rule: string;
  severity: Severity;
  message: string;
};

function addFinding(
  findings: Finding[],
  file: string,
  line: number,
  rule: string,
  severity: Severity,
  message: string
) {
  findings.push({ file, line, rule, severity, message });
}

async function scanDirectory(
  root: string,
  current: string,
  findings: Finding[],
  counts: { files: number }
): Promise<void> {
  const entries = await readdir(current, { withFileTypes: true });

  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;

    const fullPath = path.join(current, entry.name);

    if (entry.isDirectory()) {
      await scanDirectory(root, fullPath, findings, counts);
      continue;
    }

    if (!entry.isFile() || !extensions.has(path.extname(entry.name))) {
      continue;
    }

    const relative = path.relative(root, fullPath);
    const content = await readFile(fullPath, "utf8");
    counts.files++;

    content.split(/\r?\n/).forEach((line, index) => {
      const trimmed = line.trim();
      const lineNumber = index + 1;
      const isComment = /^(\/\/|\/\*|\*|#)/.test(trimmed);

      // HIGH: FIXME comments
      if (isComment && /\bFIXME\b/i.test(line)) {
        addFinding(
          findings, relative, lineNumber,
          "FIXME", "HIGH",
          "Code contains a FIXME comment requiring review."
        );
      }

      // MEDIUM: TODO comments
      if (isComment && /\bTODO\b/i.test(line)) {
        addFinding(
          findings, relative, lineNumber,
          "TODO", "MEDIUM",
          "Pending development task found."
        );
      }

      if (isComment) return;

      // HIGH: Potential hardcoded credentials
      const secretMatch = line.match(
        /\b(?:password|passwd|secret|api[_-]?key|access[_-]?token)\b\s*[:=]\s*(['"])([^'"]{8,})\1/i
      );

      if (
        secretMatch &&
        !/(your|example|changeme|placeholder|dummy|test)/i.test(secretMatch[2])
      ) {
        addFinding(
          findings, relative, lineNumber,
          "HARDCODED_SECRET", "HIGH",
          "Possible hardcoded credential. Review and use environment variables."
        );
      }

      // HIGH: Dynamic code execution
      if (/\beval\s*\(|\bnew\s+Function\s*\(/.test(line)) {
        addFinding(
          findings, relative, lineNumber,
          "UNSAFE_EVAL", "HIGH",
          "Dynamic code execution detected. Review input validation and alternatives."
        );
      }

      // MEDIUM: Empty catch block on one line
      if (/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/.test(line)) {
        addFinding(
          findings, relative, lineNumber,
          "EMPTY_CATCH", "MEDIUM",
          "Empty catch block may hide errors."
        );
      }

      // LOW: Console logging
      if (/\bconsole\.log\s*\(/.test(line)) {
        addFinding(
          findings, relative, lineNumber,
          "DEBUG_LOG", "LOW",
          "Console log statement found."
        );
      }

      // LOW: Debugger statement
      if (/\bdebugger\s*;?/.test(line)) {
        addFinding(
          findings, relative, lineNumber,
          "DEBUGGER", "LOW",
          "Debugger statement should be reviewed before release."
        );
      }
    });
  }
}

export const scanRepositoryTool: ToolDefinition = {
  name: "scan_repository",

  description:
    "Scan a local source-code repository for code quality and security signals.",

  inputSchema: {
    type: "object",
    properties: {
      path: { type: "string" }
    },
    additionalProperties: false
  },

  annotations: {
    readOnly: true,
    destructive: false,
    idempotent: true
  },

  async execute(input) {
    const base = process.cwd();
    const requested = typeof input.path === "string" ? input.path : ".";
    const root = path.resolve(base, requested);
    const relative = path.relative(base, root);

    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      throw new Error("Scanning outside the current project is not allowed.");
    }

    const findings: Finding[] = [];
    const counts = { files: 0 };

    await scanDirectory(root, root, findings, counts);

    const severityCounts = {
      HIGH: findings.filter(f => f.severity === "HIGH").length,
      MEDIUM: findings.filter(f => f.severity === "MEDIUM").length,
      LOW: findings.filter(f => f.severity === "LOW").length
    };

    return {
      status: "completed",
      repository: path.basename(root),
      scannedFiles: counts.files,
      totalFindings: findings.length,
      severityCounts,
      findings,
      summary: findings.length === 0
        ? "No configured quality signals found."
        : `${findings.length} quality signals found across ${counts.files} files.`
    } as JsonObject;
  }
};
