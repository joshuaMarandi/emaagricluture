import "server-only";
import type { PaymentProvider } from "./types";
import { mockProvider } from "./providers/mock";
import { selcomProvider } from "./providers/selcom";
import { createGenericHostedProvider } from "./providers/generic-hosted";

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
  payme: createGenericHostedProvider({
    id: "payme",
    displayName: "Payme Africa",
    envPrefix: "PAYME",
    defaults: { createPath: "/v1/payments", signatureHeader: "x-payme-signature" },
  }),
};

export function getActiveProvider(): PaymentProvider {
  const id = (process.env.PAYMENT_PROVIDER || "mock").toLowerCase();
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
