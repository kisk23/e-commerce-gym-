import { defineRouteConfig } from "@medusajs/admin-sdk"
import { useEffect, useState } from "react"

type WeeklyPlan = {
  id: string
  title: string
  price_amount: number | string
  duration_weeks: number
  discount_percentage: number
  free_delivery: boolean
  benefits_text: string | null
  rank: number
  is_active: boolean
}

type WeeklySubscriber = {
  id: string
  status: string
  plan_title: string | null
  bundle_title: string | null
  delivery_day: string
  start_date: string
  number_of_weeks: number
  weeks_left: number
  customer: {
    email: string | null
    first_name: string | null
    last_name: string | null
    phone: string | null
  } | null
}

type DeliveryItem = {
  product_id: string
  variant_id: string
  title: string
  quantity: number
  unit_price: number
}

type DeliveryStatus =
  | "scheduled"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "missed"
  | "cancelled"

type WeeklyDelivery = {
  id: string
  week_number: number
  number_of_weeks: number
  scheduled_date: string
  status: DeliveryStatus
  is_skipped: boolean
  add_ons: DeliveryItem[]
  items: DeliveryItem[]
  bundle_title: string | null
  address: {
    address_1?: string
    address_2?: string
    city?: string
    province?: string
    country_code?: string
  } | null
  customer: {
    id: string
    first_name: string | null
    last_name: string | null
    phone: string | null
  } | null
}

type PlanForm = {
  id: string | null
  title: string
  price_amount: number
  duration_weeks: number
  discount_percentage: number
  free_delivery: boolean
  benefits_text: string
  rank: number
  is_active: boolean
}

const DEFAULT_FORM: PlanForm = {
  id: null,
  title: "",
  price_amount: 0,
  duration_weeks: 4,
  discount_percentage: 5,
  free_delivery: false,
  benefits_text: "",
  rank: 0,
  is_active: true,
}

const STATUS_ACTIONS: { value: DeliveryStatus; label: string }[] = [
  { value: "preparing", label: "Preparing" },
  { value: "out_for_delivery", label: "Out for delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "missed", label: "Missed" },
  { value: "cancelled", label: "Cancelled" },
]

const STATUS_LABELS: Record<string, string> = {
  scheduled: "Scheduled",
  preparing: "Preparing",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  missed: "Missed",
  cancelled: "Cancelled",
}

const capitalize = (value?: string | null) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : "-"

const formatWeight = (units: number) => {
  const grams = Math.max(0, Number(units) || 0) * 100
  return grams >= 1000 ? `${(grams / 1000).toFixed(grams % 1000 === 0 ? 0 : 1)}kg` : `${grams}g`
}

const formatName = (
  customer: { first_name: string | null; last_name: string | null } | null
) => {
  const full = `${customer?.first_name || ""} ${customer?.last_name || ""}`.trim()
  return full || "-"
}

const formatAddress = (address: WeeklyDelivery["address"]) => {
  if (!address) {
    return "-"
  }

  return [address.address_1, address.address_2, address.city, address.province]
    .filter(Boolean)
    .join(", ") || "-"
}

const shiftDate = (isoDate: string, days: number) => {
  const date = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) {
    return isoDate
  }
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const SubscriptionsPage = () => {
  const [plans, setPlans] = useState<WeeklyPlan[]>([])
  const [subscribers, setSubscribers] = useState<WeeklySubscriber[]>([])
  const [deliveries, setDeliveries] = useState<WeeklyDelivery[]>([])
  const [weekRange, setWeekRange] = useState<{ from: string; to: string }>({
    from: "",
    to: "",
  })
  const [selectedFrom, setSelectedFrom] = useState<string | null>(null)
  const [form, setForm] = useState<PlanForm>(DEFAULT_FORM)
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [updatingDeliveryId, setUpdatingDeliveryId] = useState<string | null>(null)
  const [cancellingSubId, setCancellingSubId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const resetForm = () => {
    setForm(DEFAULT_FORM)
  }

  const loadData = async (fromOverride?: string | null) => {
    const activeFrom = fromOverride !== undefined ? fromOverride : selectedFrom
    const deliveriesUrl = activeFrom
      ? `/admin/weekly-deliveries?from=${encodeURIComponent(activeFrom)}`
      : "/admin/weekly-deliveries"

    setIsLoading(true)

    try {
      const [plansRes, subscribersRes, deliveriesRes] = await Promise.all([
        fetch("/admin/weekly-plans"),
        fetch("/admin/weekly-subscriptions"),
        fetch(deliveriesUrl),
      ])

      if (!plansRes.ok || !subscribersRes.ok || !deliveriesRes.ok) {
        setMessage("Could not load weekly subscription data.")
        return
      }

      const plansBody = (await plansRes.json()) as { plans?: WeeklyPlan[] }
      const subscribersBody = (await subscribersRes.json()) as {
        subscribers?: WeeklySubscriber[]
      }
      const deliveriesBody = (await deliveriesRes.json()) as {
        from?: string
        to?: string
        deliveries?: WeeklyDelivery[]
      }

      setPlans(plansBody.plans || [])
      setSubscribers(subscribersBody.subscribers || [])
      setDeliveries(deliveriesBody.deliveries || [])
      setWeekRange({
        from: deliveriesBody.from || "",
        to: deliveriesBody.to || "",
      })
    } catch {
      setMessage("Could not load weekly subscription data.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadData(null)
  }, [])

  const savePlan = async () => {
    setIsSubmitting(true)
    setMessage(null)

    try {
      const url = form.id
        ? `/admin/weekly-plans/${form.id}`
        : "/admin/weekly-plans"
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          title: form.title.trim(),
          price_amount: form.price_amount,
          duration_weeks: form.duration_weeks,
          discount_percentage: form.discount_percentage,
          free_delivery: form.free_delivery,
          benefits_text: form.benefits_text.trim(),
          rank: form.rank,
          is_active: form.is_active,
        }),
      })

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          message?: string
        } | null
        setMessage(body?.message || "Could not save weekly plan.")
        return
      }

      setMessage(form.id ? "Weekly plan updated." : "Weekly plan created.")
      resetForm()
      await loadData()
    } catch {
      setMessage("Could not save weekly plan.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const editPlan = (plan: WeeklyPlan) => {
    setForm({
      id: plan.id,
      title: plan.title,
      price_amount: Math.max(0, Number(plan.price_amount) || 0),
      duration_weeks: Math.max(1, Number(plan.duration_weeks) || 1),
      discount_percentage: Math.max(0, Number(plan.discount_percentage) || 0),
      free_delivery: !!plan.free_delivery,
      benefits_text: plan.benefits_text || "",
      rank: Math.max(0, Number(plan.rank) || 0),
      is_active: !!plan.is_active,
    })
    setMessage(null)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const deactivatePlan = async (planId: string) => {
    if (!confirm("Deactivate this weekly plan?")) {
      return
    }

    setMessage(null)

    try {
      const response = await fetch(`/admin/weekly-plans/${planId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          message?: string
        } | null
        setMessage(body?.message || "Could not deactivate weekly plan.")
        return
      }

      setMessage("Weekly plan deactivated.")
      await loadData()
    } catch {
      setMessage("Could not deactivate weekly plan.")
    }
  }

  const updateDelivery = async (
    deliveryId: string,
    payload: { status?: DeliveryStatus; is_skipped?: boolean }
  ) => {
    setUpdatingDeliveryId(deliveryId)
    setMessage(null)

    try {
      const response = await fetch(`/admin/weekly-deliveries/${deliveryId}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          message?: string
        } | null
        setMessage(body?.message || "Could not update delivery.")
        return
      }

      const result = (await response.json()) as {
        email_sent?: boolean | null
      }

      if (payload.is_skipped !== undefined) {
        setMessage(
          payload.is_skipped
            ? "Delivery marked as skipped."
            : "Delivery unskipped."
        )
      } else if (result.email_sent === false) {
        setMessage(
          "Delivery status updated, but the notification email failed to send."
        )
      } else {
        setMessage("Delivery status updated.")
      }

      await loadData()
    } catch {
      setMessage("Could not update delivery.")
    } finally {
      setUpdatingDeliveryId(null)
    }
  }

  const cancelSubscription = async (subscriptionId: string) => {
    if (
      !confirm(
        "Cancel this subscription and all remaining scheduled deliveries?"
      )
    ) {
      return
    }

    setCancellingSubId(subscriptionId)
    setMessage(null)

    try {
      const response = await fetch(
        `/admin/weekly-subscriptions/${subscriptionId}`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
          },
          body: JSON.stringify({ status: "cancelled" }),
        }
      )

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          message?: string
        } | null
        setMessage(body?.message || "Could not cancel subscription.")
        return
      }

      const result = (await response.json()) as {
        cancelled_deliveries?: number
      }
      const count = Number(result.cancelled_deliveries || 0)
      setMessage(
        `Subscription cancelled (${count} remaining ${
          count === 1 ? "delivery" : "deliveries"
        } cancelled).`
      )
      await loadData()
    } catch {
      setMessage("Could not cancel subscription.")
    } finally {
      setCancellingSubId(null)
    }
  }

  const navigateWeek = (daysOffset: number | null) => {
    if (daysOffset === null) {
      setSelectedFrom(null)
      void loadData(null)
      return
    }

    const base = selectedFrom || weekRange.from
    if (!base) {
      return
    }

    const nextFrom = shiftDate(base, daysOffset)
    setSelectedFrom(nextFrom)
    void loadData(nextFrom)
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {message ? (
        <div
          role="status"
          className="rounded-md border border-ui-border-base bg-ui-bg-subtle px-4 py-2 text-sm text-ui-fg-base"
        >
          {message}
        </div>
      ) : null}

      {/* Weekly plans form */}
      <section className="rounded-lg border border-ui-border-base p-4 bg-ui-bg-base">
        <h1 className="text-xl font-semibold mb-1">
          {form.id ? "Edit Weekly Plan" : "Create Weekly Plan"}
        </h1>
        <p className="text-ui-fg-subtle text-sm mb-4">
          Configure weekly subscription duration, discount, delivery benefit,
          and status.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-xs text-ui-fg-subtle">
            Plan title
            <input
              placeholder="e.g. Four weeks"
              className="rounded-md border border-ui-border-base px-3 py-2 text-sm text-ui-fg-base"
              value={form.title}
              onChange={(event) =>
                setForm((current) => ({ ...current, title: event.target.value }))
              }
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-ui-fg-subtle">
            Duration (weeks)
            <input
              type="number"
              min={1}
              max={104}
              value={form.duration_weeks}
              className="rounded-md border border-ui-border-base px-3 py-2 text-sm text-ui-fg-base"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  duration_weeks: Math.max(
                    1,
                    Math.min(104, Math.round(Number(event.target.value) || 1))
                  ),
                }))
              }
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-ui-fg-subtle">
            Price (AED)
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.price_amount}
              className="rounded-md border border-ui-border-base px-3 py-2 text-sm text-ui-fg-base"
              onChange={(event) => {
                const parsed = Number(event.target.value)
                setForm((current) => ({
                  ...current,
                  price_amount:
                    Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
                }))
              }}
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-ui-fg-subtle">
            Discount (%)
            <input
              type="number"
              min={0}
              max={99}
              value={form.discount_percentage}
              className="rounded-md border border-ui-border-base px-3 py-2 text-sm text-ui-fg-base"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  discount_percentage: Math.max(
                    0,
                    Math.min(99, Math.round(Number(event.target.value) || 0))
                  ),
                }))
              }
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-ui-fg-subtle">
            Display rank
            <input
              type="number"
              min={0}
              max={1000}
              value={form.rank}
              className="rounded-md border border-ui-border-base px-3 py-2 text-sm text-ui-fg-base"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  rank: Math.max(
                    0,
                    Math.min(1000, Math.round(Number(event.target.value) || 0))
                  ),
                }))
              }
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-ui-fg-subtle md:col-span-2">
            Benefits text
            <textarea
              rows={2}
              placeholder="e.g. Fresh produce delivered every week"
              className="rounded-md border border-ui-border-base px-3 py-2 text-sm text-ui-fg-base"
              value={form.benefits_text}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  benefits_text: event.target.value,
                }))
              }
            />
          </label>

          <label className="flex items-center gap-2 text-sm text-ui-fg-base">
            <input
              type="checkbox"
              checked={form.free_delivery}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  free_delivery: event.target.checked,
                }))
              }
            />
            Free delivery
          </label>

          <label className="flex items-center gap-2 text-sm text-ui-fg-base">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  is_active: event.target.checked,
                }))
              }
            />
            Active
          </label>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => void savePlan()}
            disabled={isSubmitting || !form.title.trim()}
            className="rounded-md bg-ui-bg-interactive text-ui-fg-on-color px-4 py-2 text-sm disabled:opacity-50"
          >
            {isSubmitting
              ? "Saving..."
              : form.id
              ? "Update plan"
              : "Create plan"}
          </button>
          {form.id ? (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-md border border-ui-border-base px-4 py-2 text-sm"
            >
              Cancel
            </button>
          ) : null}
        </div>
      </section>

      {/* Weekly plans list */}
      <section className="rounded-lg border border-ui-border-base p-4 bg-ui-bg-base">
        <h2 className="text-lg font-semibold mb-3">Weekly Plans</h2>
        {isLoading && !plans.length ? (
          <p className="text-ui-fg-subtle text-sm">Loading plans...</p>
        ) : null}
        {!isLoading && !plans.length ? (
          <p className="text-ui-fg-subtle text-sm">No weekly plans found.</p>
        ) : null}

        <div className="flex flex-col gap-3">
          {plans.map((plan) => (
            <article
              key={plan.id}
              className="rounded-md border border-ui-border-base p-3"
            >
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium">{plan.title}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        plan.is_active
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {plan.is_active ? "Active" : "Inactive"}
                    </span>
                    {plan.free_delivery ? (
                      <span className="rounded-full bg-blue-100 text-blue-800 px-2 py-0.5 text-xs">
                        Free delivery
                      </span>
                    ) : null}
                  </div>
                  <p className="text-ui-fg-subtle text-sm">
                    {plan.duration_weeks} week(s) · Price: AED{" "}
                    {Number(plan.price_amount || 0)} · Discount:{" "}
                    {plan.discount_percentage}% · Rank: {plan.rank}
                  </p>
                  {plan.benefits_text ? (
                    <p className="text-ui-fg-subtle text-sm">
                      {plan.benefits_text}
                    </p>
                  ) : null}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => editPlan(plan)}
                    className="rounded-md border border-ui-border-base px-3 py-1 text-sm"
                  >
                    Edit
                  </button>
                  {plan.is_active ? (
                    <button
                      type="button"
                      onClick={() => void deactivatePlan(plan.id)}
                      className="rounded-md border border-red-300 text-red-700 px-3 py-1 text-sm"
                    >
                      Deactivate
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* This week's deliveries */}
      <section className="rounded-lg border border-ui-border-base p-4 bg-ui-bg-base">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-lg font-semibold">
              {selectedFrom ? "Deliveries" : "This Week's Deliveries"}
            </h2>
            {weekRange.from && weekRange.to ? (
              <p className="text-xs text-ui-fg-subtle">
                {weekRange.from} to {weekRange.to}
              </p>
            ) : null}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigateWeek(-7)}
              className="rounded-md border border-ui-border-base px-3 py-1 text-xs"
            >
              Previous week
            </button>
            <button
              type="button"
              onClick={() => navigateWeek(null)}
              className="rounded-md border border-ui-border-base px-3 py-1 text-xs"
            >
              This week
            </button>
            <button
              type="button"
              onClick={() => navigateWeek(7)}
              className="rounded-md border border-ui-border-base px-3 py-1 text-xs"
            >
              Next week
            </button>
          </div>
        </div>

        {!deliveries.length ? (
          <p className="text-ui-fg-subtle text-sm">
            No deliveries scheduled for this week.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {deliveries.map((delivery) => {
              const isBusy = updatingDeliveryId === delivery.id

              return (
                <article
                  key={delivery.id}
                  className="rounded-md border border-ui-border-base p-3 flex flex-col gap-3"
                >
                  <div className="flex flex-wrap justify-between items-start gap-2">
                    <div className="flex flex-col gap-0.5 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">
                          {delivery.scheduled_date}
                        </span>
                        <span className="text-ui-fg-subtle">
                          Week {delivery.week_number} of{" "}
                          {delivery.number_of_weeks}
                        </span>
                        <span className="rounded-full bg-ui-bg-subtle border border-ui-border-base px-2 py-0.5 text-xs font-medium">
                          {STATUS_LABELS[delivery.status] || delivery.status}
                        </span>
                        {delivery.is_skipped ? (
                          <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-xs font-medium">
                            Skipped
                          </span>
                        ) : null}
                      </div>
                      <p className="text-ui-fg-base">
                        {formatName(delivery.customer)} ·{" "}
                        {delivery.customer?.phone || "No phone"}
                      </p>
                      <p className="text-ui-fg-subtle text-xs">
                        Bundle: {delivery.bundle_title || "Custom bundle"} ·
                        Address: {formatAddress(delivery.address)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void updateDelivery(delivery.id, {
                          is_skipped: !delivery.is_skipped,
                        })
                      }
                      className={`rounded-md border px-3 py-1 text-xs font-medium disabled:opacity-50 ${
                        delivery.is_skipped
                          ? "border-amber-400 bg-amber-50 text-amber-900"
                          : "border-ui-border-base text-ui-fg-base"
                      }`}
                    >
                      {delivery.is_skipped ? "Unskip week" : "Skip week"}
                    </button>
                  </div>

                  {/* Bundle items + add-ons view */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-ui-bg-subtle rounded-md p-2.5">
                    <div>
                      <p className="font-semibold text-ui-fg-base mb-1">
                        Bundle items
                      </p>
                      {delivery.items.length ? (
                        <ul className="list-disc list-inside text-ui-fg-subtle">
                          {delivery.items.map((item, idx) => (
                            <li key={`${item.variant_id}-${idx}`}>
                              {item.title} ({formatWeight(item.quantity)})
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-ui-fg-subtle">No items</p>
                      )}
                    </div>

                    <div>
                      <p className="font-semibold text-ui-fg-base mb-1">
                        Add-ons
                      </p>
                      {delivery.add_ons.length ? (
                        <ul className="list-disc list-inside text-ui-fg-subtle">
                          {delivery.add_ons.map((addon, idx) => (
                            <li key={`${addon.variant_id}-${idx}`}>
                              {addon.title} ({formatWeight(addon.quantity)})
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-ui-fg-subtle">No add-ons</p>
                      )}
                    </div>
                  </div>

                  {/* Status buttons */}
                  <div className="flex flex-wrap gap-2">
                    {STATUS_ACTIONS.map((action) => {
                      const isCurrent = delivery.status === action.value
                      return (
                        <button
                          key={action.value}
                          type="button"
                          disabled={isBusy || isCurrent}
                          onClick={() =>
                            void updateDelivery(delivery.id, {
                              status: action.value,
                            })
                          }
                          className={`rounded-md border px-3 py-1 text-xs font-medium disabled:opacity-50 ${
                            isCurrent
                              ? "border-ui-fg-base bg-ui-fg-base text-ui-bg-base"
                              : action.value === "cancelled" ||
                                action.value === "missed"
                              ? "border-red-300 text-red-700 hover:bg-red-50"
                              : "border-ui-border-base text-ui-fg-base hover:bg-ui-bg-subtle"
                          }`}
                        >
                          {action.label}
                        </button>
                      )
                    })}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* Subscribers table (contact details only; never date of birth) */}
      <section className="rounded-lg border border-ui-border-base p-4 bg-ui-bg-base">
        <h2 className="text-lg font-semibold mb-3">Subscribers</h2>
        {!subscribers.length ? (
          <p className="text-ui-fg-subtle text-sm">No subscribers found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-ui-border-base">
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Phone</th>
                  <th className="py-2 pr-3">Plan</th>
                  <th className="py-2 pr-3">Bundle</th>
                  <th className="py-2 pr-3">Delivery Day</th>
                  <th className="py-2 pr-3">Weeks Left</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((subscriber) => (
                  <tr
                    key={subscriber.id}
                    className="border-b border-ui-border-base"
                  >
                    <td className="py-2 pr-3">
                      <div className="flex flex-col">
                        <span>{formatName(subscriber.customer)}</span>
                        <span className="text-ui-fg-subtle text-xs">
                          {subscriber.customer?.email || "-"}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 pr-3">
                      {subscriber.customer?.phone || "-"}
                    </td>
                    <td className="py-2 pr-3">
                      {subscriber.plan_title || "-"}
                    </td>
                    <td className="py-2 pr-3">
                      {subscriber.bundle_title || "Custom bundle"}
                    </td>
                    <td className="py-2 pr-3">
                      {capitalize(subscriber.delivery_day)}
                    </td>
                    <td className="py-2 pr-3">
                      {subscriber.weeks_left} / {subscriber.number_of_weeks}
                    </td>
                    <td className="py-2 pr-3">
                      {capitalize(subscriber.status)}
                    </td>
                    <td className="py-2 pr-3">
                      {subscriber.status !== "cancelled" ? (
                        <button
                          type="button"
                          disabled={cancellingSubId === subscriber.id}
                          onClick={() => void cancelSubscription(subscriber.id)}
                          className="rounded-md border border-red-300 text-red-700 hover:bg-red-50 px-2.5 py-1 text-xs font-medium disabled:opacity-50"
                        >
                          {cancellingSubId === subscriber.id
                            ? "Cancelling..."
                            : "Cancel subscription"}
                        </button>
                      ) : (
                        <span className="text-xs text-ui-fg-subtle">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Subscriptions",
})

export default SubscriptionsPage
