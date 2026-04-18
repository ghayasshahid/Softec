// sessionStorage — clears when the browser tab/window is closed
const KEY = "oic_subscribed";

export function isSubscribed(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(KEY) === "true";
}

export function subscribe(): void {
  sessionStorage.setItem(KEY, "true");
}

export function unsubscribe(): void {
  sessionStorage.removeItem(KEY);
}
