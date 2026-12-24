import { listBundles } from "@lib/data/bundles"
import { retrieveCustomer } from "@lib/data/customer"
import { listWeeklyPlans } from "@lib/data/weekly-subscriptions"
import SubscribeFlow from "@modules/weekly-subscription/components/subscribe-flow"
import { Metadata } from "next"
import { redirect } from "next/navigation"

export const metadata: Metadata = {
  title: "Subscribe",
  description: "Set up a weekly delivery.",
}

export default async function SubscribePage(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ bundle?: string }>
}) {
  const { countryCode } = await props.params
  const { bundle } = await props.searchParams
  const customer = await retrieveCustomer()

  if (!customer) {
    const back = `/${countryCode}/subscribe${
      bundle ? `?bundle=${encodeURIComponent(bundle)}` : ""
    }`
    redirect(`/${countryCode}/account?redirect=${encodeURIComponent(back)}`)
  }

  const [plans, bundles] = await Promise.all([
    listWeeklyPlans(),
    listBundles(),
  ])
  const saved =
    customer.addresses?.find((entry) => entry.is_default_shipping) ??
    customer.addresses?.[0]

  return (
    <div className="content-container py-10">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-primary mb-6">
          Weekly delivery
        </h1>
        <SubscribeFlow
          countryCode={countryCode}
          plans={plans}
          bundles={bundles}
          initialBundleId={
            bundle === "custom" || bundles.some((b) => b.id === bundle)
              ? bundle!
              : bundles[0]?.id ?? "custom"
          }
          initialPhone={customer.phone ?? ""}
          initialAddress={{
            first_name: saved?.first_name ?? customer.first_name ?? "",
            last_name: saved?.last_name ?? customer.last_name ?? "",
            address_1: saved?.address_1 ?? "",
            address_2: saved?.address_2 ?? "",
            city: saved?.city ?? "",
          }}
        />
      </div>
    </div>
  )
}
