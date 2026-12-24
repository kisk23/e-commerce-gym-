"use client"

import Image from "next/image"
import { useParams, useRouter } from "next/navigation"
import { clx } from "@medusajs/ui"
import { Fire, ShoppingBag, ShoppingCart } from "@medusajs/icons"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { StoreBundle } from "@lib/types/bundle"
import { convertToLocale } from "@lib/util/money"
import {
  calculateBundleDiscountedPrice,
  calculateBundleOriginalPrice,
} from "@modules/bundle/utils/bundle-calculations"

type Props = {
  bundle: StoreBundle
  onAddToCart?: () => void | Promise<void>
  isAdding?: boolean
}

const FALLBACK_THUMBNAIL = "/Logo.svg"
const MAX_THUMBNAILS = 4

export default function BundleView({
  bundle,
  onAddToCart,
  isAdding = false,
}: Props) {
  const router = useRouter()
  const countryCode = useParams()?.countryCode as string | undefined
  const title = bundle.title
  const subtitle = bundle.description || "Fresh and nutritious"

  const totalProducts = bundle.items?.length || 0

  // Unique, non-empty item thumbnails in bundle order.
  const itemThumbnails: string[] = []
  for (const item of bundle.items || []) {
    if (item.thumbnail && !itemThumbnails.includes(item.thumbnail)) {
      itemThumbnails.push(item.thumbnail)
    }
  }

  const shownThumbnails =
    itemThumbnails.length > 0
      ? itemThumbnails.slice(0, MAX_THUMBNAILS)
      : [FALLBACK_THUMBNAIL]

  // Products not represented by a displayed thumbnail (e.g. 7-product bundle
  // showing 4 images -> "+3").
  const hiddenCount = Math.max(0, totalProducts - shownThumbnails.length)

  const calories = bundle.total_calories
  const weightG = bundle.total_weight
  const productCount = totalProducts
  const includes =
    bundle.items?.map((i) => ({
      product_title: i.product_title,
      product_handle: i.product_handle,
      weight: i.weight,
      calories: i.calories,
      carbs: i.carbs,
      fat: i.fat,
      protein: i.protein,
    })) || []

  const discountPct = bundle.discount_percentage || 0
  const originalPrice = calculateBundleOriginalPrice(bundle)
  const discountedPrice = calculateBundleDiscountedPrice(bundle)
  const currencyCode = bundle.currency_code || "aed"

  const handleAdd = () => {
    if (!onAddToCart) {
      return
    }
    onAddToCart()
  }

  // const getCurrencySymbol = (currencyCode: string, locale = "en") => {
  //   return new Intl.NumberFormat(locale, {
  //     style: "currency",
  //     currency: currencyCode.toUpperCase(),
  //     minimumFractionDigits: 0,
  //     maximumFractionDigits: 0,
  //   })
  //     .format(0)
  //     .replace(/\d/g, "")
  //     .trim()
  // }

  return (
    <div
      className="w-full h-full max-w-[400px] mx-auto flex flex-col rounded-[26px] overflow-hidden bg-white border border-gray-200 hover:shadow-xl hover:-translate-y-1 transition-all duration-200"
      data-testid="bundle-view"
      data-bundle-id={bundle.id}
    >
      {/* IMAGE */}
      <div className="relative w-full h-[300px] bg-[#c8d8b0]">
        {shownThumbnails.length === 1 ? (
          <Image
            src={shownThumbnails[0]}
            alt={`${title} thumbnail`}
            fill
            sizes="400px"
            className="object-cover"
          />
        ) : (
          <div
            className={clx(
              "absolute inset-0 grid gap-0.5",
              shownThumbnails.length === 2
                ? "grid-cols-2 grid-rows-1"
                : "grid-cols-2 grid-rows-2"
            )}
          >
            {shownThumbnails.map((src, index) => {
              // 3-product bundles: third image spans the full bottom row.
              const isFullWidth =
                shownThumbnails.length === 3 && index === 2
              const showOverlay =
                index === shownThumbnails.length - 1 && hiddenCount > 0

              return (
                <div
                  key={src}
                  className={clx(
                    "relative overflow-hidden rounded-md",
                    isFullWidth && "col-span-2"
                  )}
                >
                  <Image
                    src={src}
                    alt={`${title} product image ${index + 1}`}
                    fill
                    sizes={isFullWidth ? "400px" : "200px"}
                    className="object-cover"
                  />

                  {showOverlay && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                      <span className="text-lg font-semibold text-white">
                        +{hiddenCount}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {discountPct > 0 && (
          <div className="absolute top-3 right-3 text-white text-sm font-semibold px-3 py-1 rounded-full bg-accent">
            -{discountPct}%
          </div>
        )}

        {bundle.bundle_type && (
          <div className="absolute top-3 left-3 text-white text-xs font-semibold px-3 py-1 rounded-full bg-secondary/80 backdrop-blur-sm">
            {bundle.bundle_type}
          </div>
        )}
      </div>

      {/* CONTENT */}
      <div className="flex flex-col flex-1 px-5 py-5">
        <div className="flex flex-col flex-1 gap-4">
          {/* Title */}
          <div>
            <h3 className="text-xl font-bold leading-tight">{title}</h3>
            <p className="text-sm text-gray-400 my-2">{subtitle}</p>
          </div>

          {/* Stats */}
          <div className="flex items-center justify-between rounded-2xl px-4 py-5 bg-beige-light/60">
            {calories !== null && calories !== undefined && (
              <div className="flex flex-col items-center gap-0.5">
                <Fire color="#213C02" />
                <span className="text-sm text-gray-500">Calories</span>
                <span className="text-sm font-bold text-gray-800">
                  {calories}
                </span>
              </div>
            )}

            {weightG !== null && weightG !== undefined && (
              <div className="flex flex-col items-center gap-0.5">
                <ShoppingBag color="#213C02" />
                <span className="text-sm text-gray-500">Weight</span>
                <span className="text-sm font-bold text-gray-800">
                  {weightG}g
                </span>
              </div>
            )}

            <div className="flex flex-col items-center gap-0.5">
              <span className="text-sm text-gray-500">Products</span>
              <span className="text-sm font-bold text-gray-800">
                {productCount}
              </span>
            </div>
          </div>

          {/* Includes */}
          {includes.length > 0 && (
            <div>
              <p className="text-sm text-gray-500 mb-2">Includes:</p>
              <div className="flex flex-wrap gap-5">
                {includes.map((item, idx) => {
                  const productHref =
                    item.product_handle && countryCode
                      ? `/${countryCode}/products/${item.product_handle}`
                      : null

                  return (
                    <div key={idx} className="flex flex-col gap-2 ">
                      {productHref ? (
                        <button
                          type="button"
                          role="link"
                          aria-label={`View ${item.product_title}`}
                          onClick={() => router.push(productHref)}
                          className="w-fit text-left text-sm font-semibold border border-gray-200 rounded-full px-3 py-1 cursor-pointer hover:text-primary hover:border-primary transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
                        >
                          {item.product_title} ({item.weight}g)
                        </button>
                      ) : (
                        <span className="w-fit text-sm font-semibold border border-gray-200 rounded-full px-3 py-1">
                          {item.product_title} ({item.weight}g)
                        </span>
                      )}
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="px-3 py-1 rounded-full bg-orange-50">
                          {item.calories} cal
                        </span>
                        <span className="px-3 py-1 rounded-full bg-blue-50">
                          {item.carbs}g carbs
                        </span>
                        <span className="px-3 py-1 rounded-full bg-yellow-50">
                          {item.fat}g fat
                        </span>
                        <span className="px-3 py-1 rounded-full bg-green-50">
                          {item.protein}g protein
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <LocalizedClientLink
            href={`/subscribe?bundle=${bundle.id}`}
            className="text-sm font-semibold text-primary underline w-fit"
            data-testid="subscribe-bundle"
          >
            Subscribe weekly
          </LocalizedClientLink>

          <div className="border-t border-gray-100" />
        </div>
        {/* Price + Actions */}
        <div className="flex items-center justify-between mt-2">
          <div className="flex flex-col">
            {discountPct > 0 && (
              <span className="text-sm text-gray-400 line-through">
                {convertToLocale({
                  amount: originalPrice,
                  currency_code: currencyCode,
                })}
              </span>
            )}
            <span className="text-2xl font-semibold text-primary leading-none">
              {convertToLocale({
                amount: discountedPrice,
                currency_code: currencyCode,
              })}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleAdd}
              disabled={isAdding}
              className="flex items-center gap-1.5 text-sm border-2 border-black font-semibold text-white rounded-md px-4 py-2 transition-colors hover:opacity-90 bg-primary"
              data-testid="add-bundle-to-cart"
            >
              <ShoppingCart />
              {isAdding ? "Adding..." : "Add"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
