import crypto from 'crypto';
import { Request } from 'express';
import { env } from '../config/env';
import { AppError } from './appError';

export interface MercadoPagoPreferenceItem {
  id: string;
  title: string;
  quantity: number;
  unit_price: number;
}

export interface MercadoPagoPreferenceResult {
  preferenceId: string;
  initPoint: string;
  sandboxInitPoint: string | null;
}

export interface MercadoPagoPaymentInfo {
  id: string;
  status: string;
  externalReference?: string;
  transactionAmount?: number;
}

export function verifyMercadoPagoSignature(req: Request, dataId: string): void {
  if (!env.mercadopagoWebhookSecret) {
    throw new AppError(
      503,
      'MERCADOPAGO_WEBHOOK_SECRET no configurado',
      'WEBHOOK_SECRET_NOT_CONFIGURED'
    );
  }

  const signatureHeader = req.headers['x-signature'];
  const requestIdHeader = req.headers['x-request-id'];
  if (typeof signatureHeader !== 'string' || typeof requestIdHeader !== 'string') {
    throw new AppError(401, 'Cabeceras de firma Mercado Pago faltantes', 'INVALID_WEBHOOK_SIGNATURE');
  }

  let ts = '';
  let v1 = '';
  for (const part of signatureHeader.split(',')) {
    const [key, value] = part.split('=').map((item) => item.trim());
    if (key === 'ts') ts = value ?? '';
    if (key === 'v1') v1 = value ?? '';
  }

  if (!ts || !v1 || !/^[0-9a-f]{64}$/i.test(v1)) {
    throw new AppError(401, 'Formato de firma x-signature inválido', 'INVALID_WEBHOOK_SIGNATURE');
  }

  const manifest = `id:${dataId.toLowerCase()};request-id:${requestIdHeader};ts:${ts};`;
  const expectedHex = crypto
    .createHmac('sha256', env.mercadopagoWebhookSecret)
    .update(manifest)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(v1.toLowerCase(), 'hex');

  if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    throw new AppError(401, 'Firma x-signature inválida', 'INVALID_WEBHOOK_SIGNATURE');
  }
}

export async function createMpCheckoutPreference(params: {
  accessToken: string;
  orderId: string;
  items: MercadoPagoPreferenceItem[];
  shippingCost: number;
}): Promise<MercadoPagoPreferenceResult> {
  const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      items: params.items,
      shipments: { cost: params.shippingCost, mode: 'not_specified' },
      external_reference: params.orderId,
      notification_url: `${env.backendPublicUrl}/api/payments/mercadopago/webhook`,
      back_urls: {
        success: `${env.frontendPublicUrl}/checkout/success?orderId=${params.orderId}`,
        failure: `${env.frontendPublicUrl}/checkout/failure?orderId=${params.orderId}`,
        pending: `${env.frontendPublicUrl}/checkout/pending?orderId=${params.orderId}`,
      },
      auto_return: 'approved',
    }),
  });

  if (!response.ok) {
    throw new AppError(502, 'Error al crear preferencia en Mercado Pago', 'MP_PREFERENCE_ERROR');
  }

  const data = (await response.json()) as {
    id: string;
    init_point: string;
    sandbox_init_point?: string;
  };

  return {
    preferenceId: data.id,
    initPoint: data.init_point,
    sandboxInitPoint: data.sandbox_init_point ?? null,
  };
}

export async function fetchMpPaymentById(
  accessToken: string,
  paymentId: string
): Promise<MercadoPagoPaymentInfo> {
  const response = await fetch(
    `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!response.ok) {
    throw new AppError(502, 'No se pudo consultar el pago en Mercado Pago', 'MP_FETCH_ERROR');
  }

  const data = (await response.json()) as {
    id: string | number;
    status: string;
    external_reference?: string;
    transaction_amount?: number;
  };

  return {
    id: String(data.id),
    status: data.status,
    externalReference: data.external_reference,
    transactionAmount: data.transaction_amount,
  };
}
