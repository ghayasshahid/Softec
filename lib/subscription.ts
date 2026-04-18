// In-memory only — resets on every page load/refresh
let _subscribed = false;

export function isSubscribed(): boolean {
  return _subscribed;
}

export function subscribe(): void {
  _subscribed = true;
}

export function unsubscribe(): void {
  _subscribed = false;
}
