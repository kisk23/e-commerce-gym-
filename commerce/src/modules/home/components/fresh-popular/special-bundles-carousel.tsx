"use client"

import { addBundleToCart } from "@lib/data/bundles"
import { StoreBundle } from "@lib/types/bundle"
import BundleView from "@modules/bundle/components/bundle-view"
import useEmblaCarousel from "embla-carousel-react"
import { useParams } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

type SpecialBundlesCarouselProps = {
  bundles: StoreBundle[]
  countryCode?: string
}

const AUTOPLAY_INTERVAL_MS = 3500

export default function SpecialBundlesCarousel({
  bundles,
  countryCode,
}: SpecialBundlesCarouselProps) {
  const params = useParams()
  const resolvedCountryCode =
    countryCode || (params?.countryCode as string) || "ae"

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    loop: true,
  })

  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([])
  const [isHovered, setIsHovered] = useState(false)
  const [isEmblaDragging, setIsEmblaDragging] = useState(false)
  const [isTouchPressed, setIsTouchPressed] = useState(false)
  const [isAddingId, setIsAddingId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const isPaused = isHovered || isEmblaDragging || isTouchPressed

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi])
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi])
  const scrollTo = useCallback(
    (index: number) => emblaApi?.scrollTo(index),
    [emblaApi]
  )

  const syncCarouselState = useCallback(() => {
    if (!emblaApi) {
      return
    }
    setScrollSnaps(emblaApi.scrollSnapList())
    setSelectedIndex(emblaApi.selectedScrollSnap())
    setCanScrollPrev(emblaApi.canScrollPrev())
    setCanScrollNext(emblaApi.canScrollNext())
  }, [emblaApi])

  const handleEmblaPointerDown = useCallback(() => {
    setIsEmblaDragging(true)
  }, [])

  const handleEmblaPointerUp = useCallback(() => {
    setIsEmblaDragging(false)
  }, [])

  useEffect(() => {
    if (!emblaApi) {
      return
    }
    syncCarouselState()
    emblaApi.on("select", syncCarouselState)
    emblaApi.on("reInit", syncCarouselState)
    emblaApi.on("pointerDown", handleEmblaPointerDown)
    emblaApi.on("pointerUp", handleEmblaPointerUp)

    return () => {
      emblaApi.off("select", syncCarouselState)
      emblaApi.off("reInit", syncCarouselState)
      emblaApi.off("pointerDown", handleEmblaPointerDown)
      emblaApi.off("pointerUp", handleEmblaPointerUp)
    }
  }, [
    emblaApi,
    syncCarouselState,
    handleEmblaPointerDown,
    handleEmblaPointerUp,
  ])

  useEffect(() => {
    if (!emblaApi || isPaused || scrollSnaps.length <= 1) {
      return
    }

    const intervalId = setInterval(() => {
      if (emblaApi.canScrollNext()) {
        emblaApi.scrollNext()
      } else {
        emblaApi.scrollTo(0)
      }
    }, AUTOPLAY_INTERVAL_MS)

    return () => clearInterval(intervalId)
  }, [emblaApi, isPaused, scrollSnaps.length])

  const onAddBundle = async (bundleId: string) => {
    setIsAddingId(bundleId)
    setMessage(null)

    try {
      await addBundleToCart({
        bundleId,
        countryCode: resolvedCountryCode,
      })
      setMessage("Bundle added to cart successfully!")
    } catch {
      setMessage("Could not add bundle to cart. Please try again.")
    } finally {
      setIsAddingId(null)
    }
  }
  useEffect(() => {
  if (!emblaApi) return

  const engine = emblaApi.internalEngine()

  console.log("Embla loop diagnostics:", {
    requestedLoop: true,
    actualLoop: engine.options.loop,
    slideCount: emblaApi.slideNodes().length,
    loopPoints: engine.slideLooper.loopPoints.length,
    viewportWidth: emblaApi.containerNode().clientWidth,
    slideWidths: emblaApi.slideNodes().map(
      (slide) => slide.getBoundingClientRect().width
    ),
  })
}, [emblaApi])

  return (
    <div
      className="w-full flex flex-col gap-6"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") {
          setIsHovered(true)
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") {
          setIsHovered(false)
        }
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") {
          setIsTouchPressed(true)
        }
      }}
      onPointerUp={(e) => {
        if (e.pointerType !== "mouse") {
          setIsTouchPressed(false)
        }
      }}
      onPointerCancel={() => {
        setIsTouchPressed(false)
        setIsEmblaDragging(false)
      }}
    >
      {/* Carousel wrapper with space for desktop side arrows */}
      <div className="relative md:px-14">
        {/* Desktop navigation arrows */}
        {scrollSnaps.length > 1 && (
          <>
            <button
              type="button"
              onClick={scrollPrev}
              disabled={!canScrollPrev}
              className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full border border-beige-dark bg-white items-center justify-center text-primary shadow-sm hover:bg-beige-light/60 hover:border-primary transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 active:scale-95"
              aria-label="Previous special bundles"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={scrollNext}
              disabled={!canScrollNext}
              className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full border border-beige-dark bg-white items-center justify-center text-primary shadow-sm hover:bg-beige-light/60 hover:border-primary transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 active:scale-95"
              aria-label="Next special bundles"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </>
        )}

        {/* Embla viewport */}
        <div
          className="overflow-hidden -mx-4 px-4 sm:mx-0 sm:px-0 py-2"
          ref={emblaRef}
        >
          <div className="flex -ml-4 sm:-ml-6 touch-pan-y cursor-grab active:cursor-grabbing">
            {bundles.map((bundle) => (
              <div
                key={bundle.id}
                className="flex-[0_0_83.333%] sm:flex-[0_0_75%] md:flex-[0_0_50%] xl:flex-[0_0_33.333333%] min-w-0 pl-4 sm:pl-6 flex"
              >
                <div className="w-full min-w-0 flex">
                  <div className="w-full min-w-0">
                    <BundleView
                      bundle={bundle}
                      onAddToCart={() => onAddBundle(bundle.id)}
                      isAdding={isAddingId === bundle.id}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Clickable pagination indicators */}
      {scrollSnaps.length > 1 && (
        <div
          className="flex items-center justify-center gap-2"
          role="tablist"
          aria-label="Special bundles pagination"
        >
          {scrollSnaps.map((_, index) => {
            const isActive = index === selectedIndex
            return (
              <button
                key={index}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Go to slide ${index + 1}`}
                onClick={() => scrollTo(index)}
                className={`h-2.5 rounded-full transition-all duration-200 ${
                  isActive
                    ? "w-6 bg-primary"
                    : "w-2.5 bg-primary/25 hover:bg-primary/50"
                }`}
              />
            )
          })}
        </div>
      )}

      {message && (
        <div
          className={`p-4 rounded-md text-center ${
            message.includes("success")
              ? "bg-green-50 border border-green-200 text-green-800"
              : "bg-red-50 border border-red-200 text-red-800"
          }`}
        >
          <p className="text-sm font-medium">{message}</p>
        </div>
      )}
    </div>
  )
}
