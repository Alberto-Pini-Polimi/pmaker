/**
 * Local bridge to Claude Code, used only by the Vite dev server (`npm run dev`).
 * It lets PMaker generate slides with the Claude subscription the person is
 * signed in with in Claude Code (`claude -p`), without any API key in the
 * browser. Reserved to local use: it only answers pages served by this same
 * dev server and never runs in the static production build.
 *
 * Routes:
 *   GET  /api/claude-code/status[?path=...]  -> { available, path, version }
 *   POST /api/claude-code/generate           -> server-sent events
 *        body { system, user, model?, effort?, claudePath? }
 *        events { type: "text", text } | { type: "done", text } | { type: "error", message }
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, join } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

const MAX_BODY = 4 * 1024 * 1024;
const EFFORTS = new Set(["low", "medium", "high", "xhigh", "max"]);
const EXECUTABLE_NAMES = new Set(["claude", "claude.exe", "claude.cmd"]);

function validUserPath(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const path = raw.trim().replace(/^"|"$/g, "").replace(/^~(?=$|[\\/])/, homedir());
  try {
    if (statSync(path).isDirectory()) {
      for (const name of ["claude.exe", "claude.cmd", "claude"]) {
        if (existsSync(join(path, name))) return join(path, name);
      }
      return undefined;
    }
  } catch {
    return undefined;
  }
  return EXECUTABLE_NAMES.has(basename(path).toLowerCase()) && existsSync(path) ? path : undefined;
}

function candidatePaths(): string[] {
  const home = homedir();
  const appData = process.env["APPDATA"] ?? "";
  const localAppData = process.env["LOCALAPPDATA"] ?? "";
  const candidates = [
    join(home, ".local", "bin", "claude.exe"),
    join(home, ".local", "bin", "claude"),
    localAppData && join(localAppData, "Microsoft", "WinGet", "Links", "claude.exe"),
    appData && join(appData, "npm", "claude.cmd"),
    join(home, ".claude", "local", "claude.exe"),
    join(home, ".claude", "local", "claude"),
    "/opt/homebrew/bin/claude",
    "/usr/local/bin/claude"
  ].filter(Boolean);

  // Copies bundled with the Claude desktop app, newest version first.
  for (const root of [appData, localAppData, join(home, "Library", "Application Support")]) {
    if (!root) continue;
    const bundle = join(root, "Claude", "claude-code");
    try {
      for (const version of readdirSync(bundle).sort().reverse()) {
        for (const name of ["claude.exe", "claude"]) candidates.push(join(bundle, version, name));
      }
    } catch {
      // Not installed there.
    }
  }
  return candidates;
}

function findOnPath(): string | undefined {
  const finder = process.platform === "win32" ? "where" : "which";
  const result = spawnSync(finder, ["claude"], { encoding: "utf8", windowsHide: true });
  if (result.status !== 0) return undefined;
  return result.stdout.split(/\r?\n/).map((line) => line.trim()).find((line) => line && existsSync(line));
}

export function findClaude(userPath?: string): string | undefined {
  return validUserPath(userPath) ??
    validUserPath(process.env["CLAUDE_PATH"]) ??
    findOnPath() ??
    candidatePaths().find((candidate) => existsSync(candidate));
}

function claudeVersion(executable: string): string | undefined {
  const result = spawnSync(executable, ["--version"], {
    encoding: "utf8",
    timeout: 30_000,
    windowsHide: true,
    shell: executable.toLowerCase().endsWith(".cmd")
  });
  return (result.stdout || result.stderr || "").trim() || undefined;
}

function sameOrigin(request: IncomingMessage): boolean {
  const origin = request.headers.origin;
  if (!origin) return request.method === "GET";
  return origin === `http://${request.headers.host ?? ""}`;
}

function sendJson(response: ServerResponse, status: number, value: unknown): void {
  const body = JSON.stringify(value);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(body);
}

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) throw new Error("Request too large.");
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function handleStatus(request: IncomingMessage, response: ServerResponse): void {
  const url = new URL(request.url ?? "", "http://localhost");
  const userPath = url.searchParams.get("path") ?? "";
  const executable = findClaude(userPath);
  sendJson(response, 200, {
    available: Boolean(executable),
    path: executable ?? null,
    version: executable ? claudeVersion(executable) ?? null : null,
    userPathInvalid: Boolean(userPath) && !validUserPath(userPath)
  });
}

async function handleGenerate(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (!sameOrigin(request)) {
    sendJson(response, 403, { error: "forbidden origin" });
    return;
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(await readBody(request)) as Record<string, unknown>;
  } catch {
    sendJson(response, 400, { error: "invalid request" });
    return;
  }

  const system = String(payload["system"] ?? "");
  const user = String(payload["user"] ?? "").trim();
  const model = String(payload["model"] ?? "").trim();
  const effort = String(payload["effort"] ?? "").trim();
  if (!user) {
    sendJson(response, 400, { error: "empty prompt" });
    return;
  }

  const executable = findClaude(String(payload["claudePath"] ?? ""));
  if (!executable) {
    sendJson(response, 503, { error: "Claude Code (claude) was not found on this computer." });
    return;
  }

  response.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-store",
    Connection: "keep-alive"
  });
  const send = (event: Record<string, unknown>): void => {
    if (!response.writableEnded) response.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  const workdir = mkdtempSync(join(tmpdir(), "pmaker-claude-"));
  const systemFile = join(workdir, "system-prompt.txt");
  writeFileSync(systemFile, system || "You write HTML slides.", "utf8");

  const args = [
    "-p",
    "--output-format", "stream-json",
    "--verbose",
    "--include-partial-messages",
    "--system-prompt-file", systemFile,
    "--no-session-persistence"
  ];
  if (model && /^[A-Za-z0-9._\-[\]]+$/.test(model)) args.push("--model", model);
  if (EFFORTS.has(effort)) args.push("--effort", effort);

  // Use the signed-in Claude account (subscription), not an API key that may
  // be set in the environment for other tools.
  const env = { ...process.env };
  delete env["ANTHROPIC_API_KEY"];

  const isCmd = executable.toLowerCase().endsWith(".cmd");
  const child = spawn(isCmd ? `"${executable}"` : executable, isCmd ? args.map((arg) => `"${arg}"`) : args, {
    cwd: workdir,
    env,
    windowsHide: true,
    shell: isCmd
  });

  let finalText: string | undefined;
  let errorMessage: string | undefined;
  let stderr = "";
  let buffer = "";
  let cancelled = false;

  response.on("close", () => {
    if (finalText === undefined && errorMessage === undefined) {
      cancelled = true;
      child.kill();
    }
  });

  child.stderr.on("data", (chunk: Buffer) => {
    stderr = (stderr + chunk.toString("utf8")).slice(-4000);
  });
  child.stdout.on("data", (chunk: Buffer) => {
    buffer += chunk.toString("utf8");
    let newline: number;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      let message: Record<string, unknown>;
      try {
        message = JSON.parse(line) as Record<string, unknown>;
      } catch {
        continue;
      }
      if (message["type"] === "stream_event") {
        const event = (message["event"] ?? {}) as Record<string, unknown>;
        const delta = (event["delta"] ?? {}) as Record<string, unknown>;
        if (event["type"] === "content_block_delta" && delta["type"] === "text_delta") {
          send({ type: "text", text: String(delta["text"] ?? "") });
        }
      } else if (message["type"] === "result") {
        const subtype = message["subtype"];
        if (message["is_error"] || (subtype !== undefined && subtype !== "success")) {
          errorMessage = String(message["result"] ?? subtype ?? "Claude Code error");
        } else {
          finalText = String(message["result"] ?? "");
        }
      }
    }
  });

  child.stdin.end(
    user + "\n\nAnswer directly with the HTML. Do not use any tool and do not create files.",
    "utf8"
  );

  await new Promise<void>((resolve) => {
    child.on("error", (error) => {
      errorMessage = error.message;
      resolve();
    });
    child.on("close", () => resolve());
  });
  rmSync(workdir, { recursive: true, force: true });
  if (cancelled) return;

  if (finalText !== undefined && !errorMessage) send({ type: "done", text: finalText });
  else send({ type: "error", message: errorMessage ?? (stderr.trim() || `claude exited with code ${child.exitCode}`) });
  response.end();
}

/** Vite plugin: adds the Claude Code routes to `npm run dev` only. */
export function claudeCodeBridge(): Plugin {
  return {
    name: "pmaker-claude-code-bridge",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = (request.url ?? "").split("?")[0];
        if (path === "/api/claude-code/status" && request.method === "GET") {
          handleStatus(request, response);
        } else if (path === "/api/claude-code/generate" && request.method === "POST") {
          void handleGenerate(request, response).catch((error: unknown) => {
            if (!response.headersSent) sendJson(response, 500, { error: String(error) });
            else response.end();
          });
        } else {
          next();
        }
      });
    }
  };
}
