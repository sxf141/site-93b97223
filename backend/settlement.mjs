// The browser supplies no payment facts. Resolve only a merchant reference
// already bound to a provider session for the authenticated buyer.
const query = `query ($ref: String!) {
  payments(filter: {orderMerchantExternalId: {eq: $ref}}) {
    orderId status testMode orderMerchantExternalId periodNumber refundStatus
    amount { amount currency } refundedAmount { amount }
    subscriptionOrder {
      id storeId testMode currency merchantProvidedBuyerIdentity orderMerchantExternalId
      status billingPeriod currentPeriodNumber currentPeriodEnd metadata
      subscriptionProduct { id storeId metadata }
      discount { couponId orderId }
    }
  }
}`;

export async function lookupSettlement(client, saved) {
  if (!saved.session_id || !saved.ref) return null;
  const response = await client.graphql.query({query, variables: {ref:saved.ref}});
  if (response.errors?.length || !Array.isArray(response.data?.payments)) return null;
  const payments = response.data.payments.filter(p => p.status === 'succeeded' && p.periodNumber === 1);
  if (payments.length !== 1) return null;
  const p = payments[0], s = p.subscriptionOrder, test = saved.mode === 'test';
  if (!s || !s.id || s.id !== p.orderId || (saved.order_id && saved.order_id !== s.id) ||
      p.testMode !== test || s.testMode !== test || s.storeId !== saved.store ||
      p.orderMerchantExternalId !== saved.ref || s.orderMerchantExternalId !== saved.ref ||
      s.merchantProvidedBuyerIdentity !== saved.buyer || s.currentPeriodNumber !== 1 ||
      !['active','canceling'].includes(s.status) || !(Date.parse(s.currentPeriodEnd) > Date.now()) ||
      s.subscriptionProduct?.id !== saved.product || s.subscriptionProduct.storeId !== saved.store ||
      ![saved.period,saved.period+'ly'].includes(s.billingPeriod?.toLowerCase()) ||
      p.refundStatus !== 'none' || Number(p.refundedAmount?.amount ?? 0) !== 0 ||
      s.currency?.toUpperCase() !== 'USD' || p.amount?.currency?.toUpperCase() !== 'USD' ||
      Number(p.amount.amount) !== saved.cents/100 ||
      (saved.coupon ? s.discount?.couponId !== saved.coupon || s.discount.orderId !== s.id : !!s.discount)) return null;
  return {storeId:s.storeId,mode:saved.mode,eventType:'subscription.payment_succeeded',data:{
    orderId:s.id,orderMerchantExternalId:s.orderMerchantExternalId,merchantProvidedBuyerIdentity:s.merchantProvidedBuyerIdentity,
    couponId:s.discount?.couponId ?? null,productId:s.subscriptionProduct.id,productMetadata:JSON.parse(s.subscriptionProduct.metadata || '{}'),
    orderMetadata:JSON.parse(s.metadata || '{}'),paymentStatus:p.status,periodNumber:p.periodNumber,
    currentPeriodEnd:s.currentPeriodEnd,billingPeriod:s.billingPeriod,currency:'USD',chargedAmount:p.amount.amount,refundedAmount:0
  }};
}
