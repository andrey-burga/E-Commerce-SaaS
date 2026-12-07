const ORDER_TOKEN_PREFIX = 'order_access_token:';

export function saveOrderAccessToken(orderId: string, token: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(`${ORDER_TOKEN_PREFIX}${orderId}`, token);
  } catch {
    // Storage quota or private browsing restrictions ignored safely
  }
}

export function getOrderAccessToken(orderId: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(`${ORDER_TOKEN_PREFIX}${orderId}`);
  } catch {
    return null;
  }
}
