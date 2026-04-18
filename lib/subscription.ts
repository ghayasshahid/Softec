const KEY = "oic_subscribed";

export function isSubscribed(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(KEY) === "true";
}

export function subscribe(): void {
  localStorage.setItem(KEY, "true");
}

export function unsubscribe(): void {
  localStorage.removeItem(KEY);
}
