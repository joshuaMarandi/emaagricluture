import "server-only";
import type { PaymentProvider } from "./types";
import { mockProvider } from "./providers/mock";
import { selcomProvider } from "./providers/selcom";
import { createGenericHostedProvider } from "./providers/generic-hosted";
import { paymeProvider } from "./providers/payme";
import { dpoProvider } from "./providers/dpo";
import type { PaymentMethod } from "./types";

/**
 * Payment provider registry. Choose the active gateway with PAYMENT_PROVIDER
 * (mock | selcom | snippe | payme). To add another gateway, implement
 * `PaymentProvider` (lib/payments/types.ts) and register it here.
 */
const providers: Record<string, PaymentProvider> = {
  mock: mockProvider,
  selcom: selcomProvider,
  snippe: createGenericHostedProvider({
    id: "snippe",
    displayName: "Snippe",
    envPrefix: "SNIPPE",
    defaults: { createPath: "/v1/payments", signatureHeader: "x-snippe-signature" },
  }),
  payme: paymeProvider,
  dpo: dpoProvider,
};

const list = (v: string | undefined) =>
  (v ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

/**
 * Routing: mobile money goes to PAYMENT_MOBILE_PROVIDER, cards to one of
 * PAYMENT_CARD_PROVIDERS (comma-separated, the customer chooses when there are
 * several). Both default to PAYMENT_PROVIDER.
 */
export function mobileProviderId() {
  return (process.env.PAYMENT_MOBILE_PROVIDER || process.env.PAYMENT_PROVIDER || "mock").toLowerCase();
}
export function cardProviderIds() {
  const ids = list(process.env.PAYMENT_CARD_PROVIDERS);
  return (ids.length ? ids : [(process.env.PAYMENT_PROVIDER || "mock").toLowerCase()]).filter((id) => providers[id]?.supports("card"));
}

/** Card gateways offered at checkout (id + name shown to the customer). */
export function cardGateways() {
  return cardProviderIds().map((id) => ({ id, name: providers[id].displayName }));
}

/** Pick the gateway for a checkout. `gateway` is the customer's card-gateway choice. */
export function providerFor(method: PaymentMethod, gateway?: string): PaymentProvider {
  if (method === "card") {
    const ids = cardProviderIds();
    const id = gateway && ids.includes(gateway) ? gateway : ids[0];
    if (!id) throw new Error("No card gateway configured (PAYMENT_CARD_PROVIDERS).");
    return resolve(id);
  }
  return resolve(mobileProviderId());
}

export function getActiveProvider(): PaymentProvider {
  return resolve((process.env.PAYMENT_PROVIDER || "mock").toLowerCase());
}

function resolve(id: string): PaymentProvider {
  if (id === "mock" && process.env.NODE_ENV === "production" && process.env.ALLOW_MOCK_PAYMENTS !== "true") {
    throw new Error("PAYMENT_PROVIDER=mock is disabled in production. Configure a real provider.");
  }
  const p = providers[id];
  if (!p) throw new Error(`Unknown PAYMENT_PROVIDER "${id}"`);
  return p;
}

export function getProvider(id: string): PaymentProvider | null {
  return providers[id] ?? null;
}

export * from "./types";
