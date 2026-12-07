import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { BUNDLE_MODULE } from "../../../modules/bundle"

type StoreQueryResponse = {
  data: {
    id: string
    supported_currencies?: (
      | {
          currency_code?: string | null
          is_default?: boolean | null
        }
      | null
    )[] | null
  }[]
}

type ProductHandleQueryResponse = {
  data: {
    id: string
    handle?: string | null
  }[]
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const bundleModuleService = req.scope.resolve(BUNDLE_MODULE)
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const bundles = await bundleModuleService.listBundles(
    {
      is_active: true,
    },
    {
      relations: ["items"],
    }
  )

  const storeResult: StoreQueryResponse = await query.graph({
    entity: "store",
    fields: ["id", "supported_currencies.currency_code", "supported_currencies.is_default"],
  })
  const supportedCurrencies =
    (storeResult.data || [])[0]?.supported_currencies || []
  const defaultCurrency =
    supportedCurrencies.find((currency) => currency?.is_default)?.currency_code ||
    supportedCurrencies.find((currency) => currency?.currency_code)?.currency_code ||
    "aed"

  const productIds = Array.from(
    new Set(
      (bundles || [])
        .flatMap((bundle) => bundle.items || [])
        .map((item) => item.product_id)
        .filter((id): id is string => Boolean(id))
    )
  )

  const productHandleMap = new Map<string, string>()

  if (productIds.length > 0) {
    const productResult: ProductHandleQueryResponse = await query.graph({
      entity: "product",
      fields: ["id", "handle"],
      filters: {
        id: productIds,
      },
    })

    for (const product of productResult.data || []) {
      if (product?.id && product?.handle) {
        productHandleMap.set(product.id, product.handle)
      }
    }
  }

  res.status(200).json({
    bundles: (bundles || []).map((bundle) => ({
      ...bundle,
      currency_code: defaultCurrency,
      items: (bundle.items || []).map((item) => ({
        ...item,
        product_handle: productHandleMap.get(item.product_id) ?? null,
      })),
    })),
  })
}
