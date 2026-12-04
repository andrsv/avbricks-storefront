import { retrieveCart } from "@lib/data/cart"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const metadata: Metadata = {
  title: "Checkout preparation",
}

export default async function Checkout() {
  const cart = await retrieveCart()
  if (!cart) notFound()

  return (
    <main className="content-container py-12">
      <h1 className="text-3xl-semi">Checkout preparation</h1>
      <p className="mt-4 max-w-2xl text-ui-fg-subtle">
        This storefront is preparing checkout only. Prices and availability will be confirmed after inventory synchronization. Payment authorization, capture, and order placement are not available yet.
      </p>
      <section className="mt-8 max-w-2xl" aria-labelledby="checkout-items-heading">
        <h2 id="checkout-items-heading" className="text-xl-semi">Requested items</h2>
        {cart.items?.length ? (
          <ul className="mt-4 divide-y divide-gray-200">
            {cart.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 py-4">
                <span>{[item.product_title, item.variant_title].filter(Boolean).join(" - ")}</span>
                <span>Quantity: {item.quantity}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-ui-fg-subtle">Your cart has no items.</p>
        )}
      </section>
      <a className="mt-8 inline-block underline" href="../cart">
        Return to cart
      </a>
    </main>
  )
}
