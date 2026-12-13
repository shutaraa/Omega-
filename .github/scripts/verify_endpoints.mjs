#!/usr/bin/env node
/**
 * Clanker #1: Watchtower & Uptime Operator (0% AI team quota, $0 runtime, 24/7).
 * Verifies live Omega Shift Press public endpoints + Back Lab lock + triggers IndexNow.
 */
import fs from "node:fs";

const PUBLIC_TARGETS = [
  "https://omega-shift-press.pages.dev/",
  "https://omega-shift-press.pages.dev/llms.txt",
  "https://omega-shift-press.pages.dev/llms-full.txt",
  "https://omega-shift-press.pages.dev/.well-known/mcp.json",
  "https://omega-shift-press.pages.dev/ai-index.json",
  "https://omega-shift-press.pages.dev/feed.xml",
  "https://omega-shift-press.pages.dev/e4a9b2f7c1d840369285f1a3c7e0b419.txt",
  "https://fluid-paradigm-engine.pages.dev/",
  "https://paradigm-check.pages.dev/",
  "https://k2-bouncer-api.jeremyensor187.workers.dev/health",
  "https://github.com/shutaraa/Omega-"
];

const LOCKED_BACKLAB_URL = "https://omega-shift-press-backlab.pages.dev/";
const INDEXNOW_HOST = "omega-shift-press.pages.dev";
const INDEXNOW_KEY = "e4a9b2f7c1d840369285f1a3c7e0b419";
const INDEXNOW_KEY_URL = `https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`;

async function run() {
  const results = [];
  let failures = 0;

  for (const url of PUBLIC_TARGETS) {
    const start = Date.now();
    try {
      const resp = await fetch(url, { headers: { "user-agent": "Clanker-01-Watchtower/1.1" } });
      const ms = Date.now() - start;
      const ok = resp.status >= 200 && resp.status < 400;
      if (!ok) failures++;
      results.push({ url, status: resp.status, ok, ms });
    } catch (err) {
      failures++;
      results.push({ url, status: 0, ok: false, error: err.message });
    }
  }

  let backlabLocked = false;
  let backlabStatus = 0;
  try {
    const bl = await fetch(LOCKED_BACKLAB_URL, {
      redirect: "manual",
      headers: { "user-agent": "Clanker-01-Watchtower/1.1" }
    });
    backlabStatus = bl.status;
    backlabLocked = bl.status === 302 || bl.status === 401 || bl.status === 403;
    if (!backlabLocked) failures++;
  } catch (err) {
    failures++;
    backlabStatus = -1;
  }

  let indexNowStatus = "skipped_failures";
  if (failures === 0) {
    try {
      const pingResp = await fetch("https://api.indexnow.org/indexnow", {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host: INDEXNOW_HOST,
          key: INDEXNOW_KEY,
          keyLocation: INDEXNOW_KEY_URL,
          urlList: [
            `https://${INDEXNOW_HOST}/`,
            `https://${INDEXNOW_HOST}/llms.txt`,
            `https://${INDEXNOW_HOST}/llms-full.txt`,
            `https://${INDEXNOW_HOST}/.well-known/mcp.json`,
            `https://${INDEXNOW_HOST}/ai-index.json`,
            `https://${INDEXNOW_HOST}/feed.xml`
          ]
        })
      });
      indexNowStatus = `http_${pingResp.status}`;
    } catch (err) {
      indexNowStatus = `error_${err.message}`;
    }
  }

  const report = {
    clanker: "Clanker-01-Watchtower",
    quota_used_from_ai_team: "0%",
    checked_at_utc: new Date().toISOString(),
    tech_red_alert: failures > 0,
    all_healthy: failures === 0,
    failures,
    backlab_lock_verified: backlabLocked,
    backlab_status: backlabStatus,
    indexnow_ping: indexNowStatus,
    endpoints: results
  };

  console.log(JSON.stringify(report, null, 2));
  if (process.env.STATUS_OUT_PATH) {
    fs.writeFileSync(process.env.STATUS_OUT_PATH, JSON.stringify(report, null, 2) + "\n", "utf8");
  }
  if (failures > 0) process.exit(1);
}

run();
