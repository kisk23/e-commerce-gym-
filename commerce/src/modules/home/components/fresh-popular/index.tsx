import { HttpTypes } from "@medusajs/types"
import { listBundles } from "@lib/data/bundles"
import { StoreBundle } from "@lib/types/bundle"
import SpecialBundlesCarousel from "./special-bundles-carousel"

type FreshPopularProps = {
  region: HttpTypes.StoreRegion
  countryCode?: string
  bundles?: StoreBundle[]
  collection?: HttpTypes.StoreCollection | null
}

export default async function FreshPopular({
  region,
  countryCode,
  bundles: initialBundles,
}: FreshPopularProps) {
  const allBundles = initialBundles ?? (await listBundles())

  const specialBundles = allBundles
    .filter(
      (bundle) => bundle.bundle_type?.trim().toLowerCase() === "special"
    )
    .map((bundle) => ({
      ...bundle,
      currency_code: bundle.currency_code || region.currency_code,
    }))

  if (!specialBundles || specialBundles.length === 0) {
    return null
  }

  const resolvedCountryCode =
    countryCode || region.countries?.[0]?.iso_2 || "ae"

  return (
    <section className="py-10 sm:py-12 bg-gradient-to-br from-beige/20 to-beige/10">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 flex flex-col items-center gap-8">
        <div className="text-center max-w-md flex flex-col gap-2">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold text-black">
            Special Bundles
          </h2>

          <p className="text-sm sm:text-base md:text-lg text-gray-500">
            Discover our specially curated bundles
          </p>
        </div>

        <SpecialBundlesCarousel
          bundles={specialBundles}
          countryCode={resolvedCountryCode}
        />
      </div>
    </section>
  )
}
