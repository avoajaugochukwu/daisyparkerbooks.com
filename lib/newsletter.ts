/** True only when the server confirms the signup was delivered. */
export async function subscribe(signup: {
  email: string;
  honeypot: string;
  turnstileToken: string;
}): Promise<boolean> {
  try {
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ form: "newsletter", ...signup }),
    });
    const result = await res.json();
    return res.ok && result.ok === true;
  } catch {
    return false;
  }
}
