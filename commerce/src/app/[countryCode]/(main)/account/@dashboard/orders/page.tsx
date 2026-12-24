import { Metadata } from "next"

import OrderOverview from "@modules/account/components/order-overview"
import BundleHistory from "@modules/account/components/bundle-history"
import Subscriptions from "@modules/account/components/subscriptions"
import { notFound } from "next/navigation"
import { listOrders } from "@lib/data/orders"
import {
  listMySubscriptions,
  listSubscriptionPlans,
} from "@lib/data/subscriptions"
import { legacySubscriptionsEnabled } from "@lib/util/features"
import Divider from "@modules/common/components/divider"
import TransferRequestForm from "@modules/account/components/transfer-request-form"

export const metadata: Metadata = {
  title: "Orders",
  description: "Overview of your previous orders.",
}

export default async function Orders(props: {
  params: Promise<{ countryCode: string }>
}) {
  const params = await props.params
  const orders = await listOrders()
  const [plans, mySubscriptions] = await Promise.all([
    listSubscriptionPlans(),
    listMySubscriptions(),
  ])

  if (!orders) {
    notFound()
  }

  return (
    <div className="w-full" data-testid="orders-page-wrapper">
      <div className="mb-8 flex flex-col gap-y-4">
        <h1 className="text-2xl-semi">Orders</h1>
        <p className="text-base-regular">
          View your previous orders and their status. You can also create
          returns or exchanges for your orders if needed.
        </p>
      </div>
      <div>
        <OrderOverview orders={orders} />
        <Divider className="my-12" />
        {legacySubscriptionsEnabled() ? (
          <>
            <Subscriptions
              plans={plans}
              activeSubscription={mySubscriptions.active_subscription}
            />
            <Divider className="my-12" />
          </>
        ) : mySubscriptions.active_subscription ? (
          <>
            <p data-testid="legacy-membership">
              {mySubscriptions.active_subscription.plan_title} membership:{" "}
              {mySubscriptions.active_subscription.discount_percentage}% off
              until{" "}
              {mySubscriptions.active_subscription.ends_at.slice(0, 10)}.
            </p>
            <Divider className="my-12" />
          </>
        ) : null}
        <BundleHistory orders={orders} countryCode={params.countryCode} />
        <Divider className="my-16" />
        <TransferRequestForm />
      </div>
    </div>
  )
}
