import { retrieveCartWithCache } from "@lib/data/cart"
import { retrieveCustomer } from "@lib/data/customer"
import { listCartPaymentMethods } from "@lib/data/payment"
import { convertToLocale } from "@lib/util/money"
import Payment from "@modules/checkout/components/payment"
import PaymentWrapper from "@modules/checkout/components/payment-wrapper"
import { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

export const metadata: Metadata = {
  title: "Subscription payment",
}

export const dynamic = "force-dynamic"

/** Pays for the separate cart made for one weekly subscription. */
export default async function WeeklyPaymentPage(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ cart?: string }>
}) {
  const { countryCode } = await props.params
  const { cart: cartId } = await props.searchParams
  const customer = await retrieveCustomer()

  if (!customer) {
    redirect(`/${countryCode}/account`)
  }

  if (!cartId || !/^cart_[A-Za-z0-9]+$/.test(cartId)) {
    notFound()
  }

  const cart = await retrieveCartWithCache(
    cartId,
    "*items, *items.metadata, *region",
    "no-store"
  )

  if (
    !cart ||
    !cart.metadata?.weekly_subscription_purchase ||
    cart.email !== customer.email
  ) {
    notFound()
  }

  const paymentMethods = await listCartPaymentMethods(cart.region_id ?? "")

  if (!paymentMethods) {
    notFound()
  }

  return (
    <div className="max-w-2xl mx-auto p-6 flex flex-col gap-4">
      <div className="rounded-2xl border p-6 flex justify-between gap-4">
        <span>{cart.items?.[0]?.title}</span>
        <span className="font-bold">
          {convertToLocale({
            amount: cart.total ?? 0,
            currency_code: cart.currency_code,
          })}
        </span>
      </div>
      <PaymentWrapper cart={cart}>
        <Payment
          cart={cart}
          availablePaymentMethods={paymentMethods}
          mode="subscription"
        />
      </PaymentWrapper>
    </div>
  )
}
