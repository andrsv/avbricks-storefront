"use client"

import { Button, Heading } from "@modules/common/components/ui"
import Divider from "@modules/common/components/divider"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"

type SummaryProps = {
  cart: HttpTypes.StoreCart
}

const Summary = ({ cart }: SummaryProps) => (
  <div className="flex flex-col gap-y-4">
    <Heading level="h2" className="text-[2rem] leading-[2.75rem]">
      Checkout preparation
    </Heading>
    <p className="text-small-regular text-ui-fg-subtle">
      Prices and availability will be confirmed after inventory synchronization.
    </p>
    <p className="text-small-regular text-ui-fg-subtle">
      No payment is collected and no order is placed at this stage.
    </p>
    <Divider />
    <LocalizedClientLink href="/checkout" data-testid="checkout-button">
      <Button className="w-full h-10" disabled={!cart.items?.length}>
        Prepare checkout
      </Button>
    </LocalizedClientLink>
  </div>
)

export default Summary
