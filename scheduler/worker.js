// Cloudflare Workers: scheduled dispatch only. No public trigger endpoint.
const endpoint = "https://api.github.com/repos/1112leo/day/actions/workflows/pages.yml/dispatches";

export default {
  async scheduled(event, env) {
    if (!env.GITHUB_PAT) throw new Error("GITHUB_PAT secret is missing");
    const response = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      headers: {
        "Authorization": "Bearer " + env.GITHUB_PAT,
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2026-03-10",
        "User-Agent": "day-scheduler"
      },
      body: JSON.stringify({ ref: "main" })
    });
    if (!response.ok) {
      console.error("GitHub dispatch failed", response.status, event.cron);
      throw new Error("GitHub dispatch HTTP " + response.status);
    }
    console.log("GitHub dispatch accepted", response.status, event.cron);
  },
  fetch() {
    return new Response("Not found", { status: 404 });
  }
};
