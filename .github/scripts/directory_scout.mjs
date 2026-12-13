#!/usr/bin/env node
/**
 * Clanker #5: AI-Highway Directory & Citation Scout (0% AI team quota, $0 runtime).
 * Collects GitHub public repo signals, MCP directory reachability, and discovery freshness.
 */
import fs from "node:fs";

async function probe(url, headers = {}) {
  const start = Date.now();
  try {
    const resp = await fetch(url, {
      headers: { "user-agent": "Clanker-05-Directory-Scout/1.0", ...headers }
    });
    const text = await resp.text();
    return { ok: resp.ok, status: resp.status, ms: Date.now() - start, text };
  } catch (err) {
    return { ok: false, status: 0, ms: Date.now() - start, error: err.message, text: "" };
  }
}

async function run() {
  const ghHeaders = { accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) {
    ghHeaders.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const gh = await probe("https://api.github.com/repos/shutaraa/Omega-", ghHeaders);
  let githubSignals = { reachable: gh.ok, status: gh.status };
  if (gh.ok) {
    try {
      const repo = JSON.parse(gh.text);
      githubSignals = {
        reachable: true,
        status: gh.status,
        stars: repo.stargazers_count ?? 0,
        forks: repo.forks_count ?? 0,
        watchers: repo.subscribers_count ?? 0,
        open_issues: repo.open_issues_count ?? 0,
        pushed_at: repo.pushed_at ?? null
      };
    } catch {
      githubSignals.parse_error = true;
    }
  }

  const directoryTargets = [
    ["glama_ai_mcp", "https://glama.ai/mcp"],
    ["directory_llmstxt_cloud", "https://directory.llmstxt.cloud/"],
    ["llmstxthub_com", "https://llmstxthub.com/"],
    ["mcp_so", "https://mcp.so/"],
    ["mcpservers_org", "https://mcpservers.org/"]
  ];
  const dirResults = await Promise.all(directoryTargets.map(async ([key, url]) => [key, await probe(url)]));
  const directories = {};
  for (const [key, res] of dirResults) {
    directories[key] = {
      status: res.status,
      reachable: res.ok,
      ms: res.ms,
      note: res.error || null
    };
  }

  const llms = await probe("https://omega-shift-press.pages.dev/llms.txt");
  const aiIdx = await probe("https://omega-shift-press.pages.dev/ai-index.json");
  const feed = await probe("https://omega-shift-press.pages.dev/feed.xml");

  const report = {
    clanker: "Clanker-05-Directory-Scout",
    quota_used_from_ai_team: "0%",
    checked_at_utc: new Date().toISOString(),
    github_billboard: githubSignals,
    directories,
    ai_discovery_files: {
      llms_txt_ok: llms.ok,
      ai_index_ok: aiIdx.ok,
      feed_xml_ok: feed.ok
    }
  };

  console.log(JSON.stringify(report, null, 2));
  if (process.env.SCOUT_OUT_PATH) {
    fs.writeFileSync(process.env.SCOUT_OUT_PATH, JSON.stringify(report, null, 2) + "\n", "utf8");
  }
}

run();
