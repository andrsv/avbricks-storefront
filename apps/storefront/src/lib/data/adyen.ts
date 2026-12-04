"use server"

export type AdyenPaymentResult = { error: string }

export async function submitAdyenPayment(
  _clientData: Record<string, unknown>,
  _cartId?: string
): Promise<AdyenPaymentResult> {
  return { error: "Payment is not available in this storefront" }
}
