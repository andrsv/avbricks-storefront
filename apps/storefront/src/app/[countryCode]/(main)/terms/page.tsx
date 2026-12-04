import { Metadata } from "next"

import { STORE_NAME } from "@lib/util/site"
import { PlaceholderNotice, PolicyPage } from "@modules/policies/templates"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Terms of service",
  description: `Terms that apply to purchases from ${STORE_NAME}.`,
}

export default function TermsPage() {
  return (
    <PolicyPage title="Terms of service">
      <PlaceholderNotice />
      <p>
        This storefront is preparing checkout only. Prices and availability will
        be confirmed after inventory synchronization. Orders and payments are
        not accepted yet.
      </p>
      <p>
        These placeholder terms must be reviewed before this storefront accepts
        orders.
      </p>
    </PolicyPage>
  )
}
