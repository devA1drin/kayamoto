import type { HandsOnFile } from "@/content/types";
import type { RunLanguage } from "./storage";

export const RUNNER_URL = "https://ce.judge0.com";
export const languages: Record<RunLanguage, { label: string; id: number; file: string; starter: string }> = {
  java: { label: "Java", id: 62, file: "Main.java", starter: `import java.util.*;
public class Main {
  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    // TODO: read the spec, process input and print the required output.
  }
}
` },
  csharp: { label: "C#", id: 51, file: "Program.cs", starter: `using System;
class Program {
  static void Main() {
    // TODO: use Console.ReadLine() and Console.WriteLine().
  }
}
` },
  python: { label: "Python · extra practice", id: 71, file: "main.py", starter: `import sys
# TODO: process sys.stdin and print the required output.
` },
  javascript: { label: "JavaScript · extra practice", id: 63, file: "main.js", starter: `const input = require("fs").readFileSync(0, "utf8");
// TODO: process input and print the required output.
` },
};

export function normalizeOutput(value: string): string {
  return value.replace(/\r\n/g, "\n").replace(/\n+$/, "");
}
export function outputMatches(actual: string, expected: string): boolean {
  return normalizeOutput(actual) === normalizeOutput(expected);
}

export interface RunResult {
  stdout: string;
  diagnostics: string;
  status: string;
  accepted: boolean;
}
interface JudgeResult {
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  token?: string;
  status: { id: number; description: string };
}

/** Direct browser → Judge0. No app-server code execution, keys or paid subscription. */
export async function runCode(language: RunLanguage, code: string, stdin: string, fixtures: HandsOnFile[], signal: AbortSignal): Promise<RunResult> {
  if (!code.trim() || code.length > 64000 || stdin.length > 64000) throw new Error("Source and stdin must each be 1–64,000 characters.");
  const additional: Record<string, string> = {};
  if (fixtures.length) {
    const { zipSync, strToU8 } = await import("fflate");
    const files = Object.fromEntries(fixtures.filter(f => /^[a-zA-Z0-9_./-]+$/.test(f.name) && !f.name.includes("..")).map(f => [f.name, strToU8(f.content)]));
    const bytes = zipSync(files);
    additional.additional_files = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(""));
  }
  const response = await fetch(`${RUNNER_URL}/submissions?base64_encoded=false&wait=true`, {
    method: "POST", headers: { "Content-Type": "application/json" }, signal,
    body: JSON.stringify({ language_id: languages[language].id, source_code: code, stdin, cpu_time_limit: 3, wall_time_limit: 8, memory_limit: 128000, ...additional }),
  });
  if (!response.ok) throw new Error(`Runner HTTP ${response.status}. The free shared service may be busy or rate-limited. Your code is saved locally; try later.`);
  let result: JudgeResult = await response.json();
  for (let attempt = 0; result.status.id <= 2 && result.token && attempt < 8; attempt++) {
    await new Promise<void>((resolve, reject) => {
      const onAbort = () => { clearTimeout(timer); reject(new DOMException("Stopped", "AbortError")); };
      const timer = setTimeout(() => { signal.removeEventListener("abort", onAbort); resolve(); }, 1000);
      signal.addEventListener("abort", onAbort, { once: true });
    });
    const poll = await fetch(`${RUNNER_URL}/submissions/${encodeURIComponent(result.token)}?base64_encoded=false`, { signal });
    if (!poll.ok) throw new Error(`Runner status HTTP ${poll.status}.`);
    result = await poll.json();
  }
  return { stdout: result.stdout ?? "", diagnostics: [result.compile_output, result.stderr, result.message].filter(Boolean).join("\n"), status: result.status.description, accepted: result.status.id === 3 };
}
