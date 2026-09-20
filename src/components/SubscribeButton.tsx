import { type ProductKey } from "@/lib/products";

// Plain form POST to the checkout route, which redirects to Stripe.
export function SubscribeButton({ product, children = "Subscribe" }: { product: ProductKey | "course" | "renter"; children?: React.ReactNode }) {
  return (
    <form action="/api/billing/checkout" method="POST">
      <input type="hidden" name="product" value={product} />
      <button className="btn-gold">{children}</button>
    </form>
  );
}
