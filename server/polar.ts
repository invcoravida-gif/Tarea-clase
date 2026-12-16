import crypto from 'node:crypto';
import type { PolarPackageId } from '../src/types.ts';

export const LUMA_POLAR_PACKAGES: Record<
  PolarPackageId,
  { name: string; envProductVar: string; defaultAmountCents: number }
> = {
  'pkg-sprint-90': {
    name: 'Aceleración Inicial 90 Días',
    envProductVar: 'POLAR_PRODUCT_SPRINT_90',
    defaultAmountCents: 0,
  },
  'pkg-fee-continuo': {
    name: 'Fee Mensual de Crecimiento',
    envProductVar: 'POLAR_PRODUCT_FEE_MENSUAL',
    defaultAmountCents: 0,
  },
  'pkg-branding-puntual': {
    name: 'Proyecto Puntual de Branding',
    envProductVar: 'POLAR_PRODUCT_BRANDING',
    defaultAmountCents: 0,
  },
};

export function isPolarPackageId(value: unknown): value is PolarPackageId {
  return (
    value === 'pkg-sprint-90' ||
    value === 'pkg-fee-continuo' ||
    value === 'pkg-branding-puntual'
  );
}

export function getPolarApiBaseUrl(): string {
  const mode = process.env.POLAR_SERVER?.trim().toLowerCase();
  return mode === 'sandbox' ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh';
}

export function getPolarAccessToken(): string | null {
  const token = process.env.POLAR_ACCESS_TOKEN?.trim();
  return token && token.length > 0 ? token : null;
}

export function getPolarProductId(packageId: PolarPackageId): string | null {
  const envName = LUMA_POLAR_PACKAGES[packageId].envProductVar;
  const val = process.env[envName]?.trim();
  return val && val.length > 0 ? val : null;
}

export function sanitizePolarCheckoutUrl(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const isPolarHost = host === 'polar.sh' || host.endsWith('.polar.sh');
    if (parsed.protocol === 'https:' && isPolarHost) {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export interface PolarCheckoutCreateResult {
  checkoutId: string;
  checkoutUrl: string;
  amountCents: number;
  currency: string;
}

export async function createPolarCheckoutSession(params: {
  packageId: PolarPackageId;
  customerEmail?: string;
  customerName?: string;
  successUrl: string;
}): Promise<PolarCheckoutCreateResult> {
  const token = getPolarAccessToken();
  if (!token) {
    throw new Error('POLAR_ACCESS_TOKEN no está configurado en el servidor.');
  }
  const productId = getPolarProductId(params.packageId);
  if (!productId) {
    throw new Error(
      `Falta configurar ${LUMA_POLAR_PACKAGES[params.packageId].envProductVar} en el servidor.`,
    );
  }

  const bodyPayload: Record<string, unknown> = {
    products: [productId],
    success_url: params.successUrl,
    metadata: {
      packageId: params.packageId,
      packageName: LUMA_POLAR_PACKAGES[params.packageId].name,
    },
  };

  if (params.customerEmail) {
    bodyPayload.customer_email = params.customerEmail;
  }
  if (params.customerName) {
    bodyPayload.customer_name = params.customerName;
  }

  const response = await fetch(`${getPolarApiBaseUrl()}/v1/checkouts/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Polar-Version': '2026-10',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(bodyPayload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    id?: string;
    url?: string;
    amount?: number;
    currency?: string;
    detail?: unknown;
    error?: string;
  };

  if (!response.ok || !data.url || !data.id) {
    console.error('Polar checkout creation error:', response.status, data);
    throw new Error(
      'No se pudo generar la sesión de pago en Polar. Verifica tu token y el ID del producto.',
    );
  }

  const safeUrl = sanitizePolarCheckoutUrl(data.url);
  if (!safeUrl) {
    throw new Error('La URL de pago devuelta por Polar no es válida.');
  }

  return {
    checkoutId: data.id,
    checkoutUrl: safeUrl,
    amountCents: typeof data.amount === 'number' ? data.amount : 0,
    currency: typeof data.currency === 'string' ? data.currency.toUpperCase() : 'USD',
  };
}

export async function fetchPolarCheckoutStatus(checkoutId: string): Promise<{
  status: string;
  amountCents: number;
  currency: string;
  customerEmail: string;
  customerName: string;
  packageId?: string;
}> {
  const token = getPolarAccessToken();
  if (!token) {
    throw new Error('POLAR_ACCESS_TOKEN no configurado.');
  }

  const response = await fetch(
    `${getPolarApiBaseUrl()}/v1/checkouts/${encodeURIComponent(checkoutId)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Polar-Version': '2026-10',
      },
    },
  );

  const data = (await response.json().catch(() => ({}))) as {
    status?: string;
    amount?: number;
    currency?: string;
    customer_email?: string;
    customer_name?: string;
    metadata?: Record<string, unknown>;
  };

  if (!response.ok) {
    throw new Error('No se pudo verificar el estado del pago en Polar.');
  }

  return {
    status: typeof data.status === 'string' ? data.status : 'open',
    amountCents: typeof data.amount === 'number' ? data.amount : 0,
    currency: typeof data.currency === 'string' ? data.currency.toUpperCase() : 'USD',
    customerEmail: typeof data.customer_email === 'string' ? data.customer_email : '',
    customerName: typeof data.customer_name === 'string' ? data.customer_name : '',
    packageId:
      typeof data.metadata?.packageId === 'string' ? data.metadata.packageId : undefined,
  };
}

export function verifyPolarWebhookSignature(
  rawBody: Buffer,
  headers: {
    webhookId: string;
    webhookTimestamp: string;
    webhookSignature: string;
  },
  secret: string,
): boolean {
  const { webhookId, webhookTimestamp, webhookSignature } = headers;
  if (!webhookId || !webhookTimestamp || !webhookSignature || !secret) {
    return false;
  }

  const tsNum = Number(webhookTimestamp);
  if (!Number.isFinite(tsNum)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsNum) > 300) {
    return false;
  }

  const keyBytes = secret.startsWith('whsec_')
    ? Buffer.from(secret.slice('whsec_'.length), 'base64')
    : Buffer.from(secret, 'utf8');

  const signedPayload = `${webhookId}.${webhookTimestamp}.${rawBody.toString('utf8')}`;
  const expectedSig = crypto
    .createHmac('sha256', keyBytes)
    .update(signedPayload, 'utf8')
    .digest('base64');

  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  const candidates = webhookSignature.split(/\s+/);

  for (const part of candidates) {
    const [version, sig] = part.split(',');
    if (version === 'v1' && sig) {
      const sigBuf = Buffer.from(sig, 'utf8');
      if (sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf)) {
        return true;
      }
    }
  }

  return false;
}
