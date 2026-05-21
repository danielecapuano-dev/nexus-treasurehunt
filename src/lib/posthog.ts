// PostHog shim — v1: replace with real PostHog server-side client
// Interface matches PostHog capture() signature so swap is mechanical

export function trackEvent(
  event: string,
  properties?: Record<string, unknown>
): void {
  console.log(`[posthog] ${event}`, properties ?? {});
}
