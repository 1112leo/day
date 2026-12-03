// Cloudflare Workers: scheduled dispatch only. No public trigger endpoint.
const endpoint = "https://api.github.com/repos/1112leo/day/actions/workflows/pages.yml/dispatches";

function shouldDispatch(scheduledTime) {
  // KST is UTC+09:00 year-round; use the scheduled instant even if invocation is delayed.
  const kst = new Date(scheduledTime + 9 * 60 * 60 * 1000);
  const day = kst.getUTCDay(), hour = kst.getUTCHours(), minute = kst.getUTCMinutes();
  return (hour === 5 && minute === 13) ||
    (day >= 1 && day <= 5 && hour >= 7 && hour <= 18 && (minute === 17 || minute === 47));
}

export default {
  async scheduled(event, env) {
    if (!shouldDispatch(event.scheduledTime)) return;
    if (!env.GITHUB_PAT) throw new Error("GITHUB_PAT secret is missing");
    // "manual" so a redirect is never followed with the PAT attached. "error" needs the
    // fetch_redirect_error compatibility flag, which our compatibility_date does not enable.
    const response = await fetch(endpoint, {
      method: "POST",
      redirect: "manual",
      headers: {
        "Authorization": "Bearer " + env.GITHUB_PAT,
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2026-03-10",
        "User-Agent": "day-scheduler"
      },
      body: JSON.stringify({ ref: "main" })
    });
    if (response.status >= 300 && response.status < 400) {
      console.error("GitHub dispatch redirected", response.status, event.cron);
      throw new Error("GitHub dispatch redirected HTTP " + response.status);
    }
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
