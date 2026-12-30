export async function bumpStat(url: string, secret: string, key: "students" | "essays_reviewed" | "ai_chats" | "schools_cracked"): Promise<void> {
  try {
    await fetch(`${url}/rest/v1/rpc/arthic_stat_increment`, {
      method: "POST",
      headers: { apikey: secret, Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ stat_key: key }),
    });
  } catch {
    // A stat bump should never block sign-up.
  }
}
