import Link from "next/link";
import { z } from "zod";
import { getCtx } from "@/server/auth/ctx";
import { listProducts } from "@/server/services/products";
import { listCategories } from "@/server/services/categories";
import { formatMoney } from "@/lib/money";
import { Button, buttonVariants } from "@/components/ui/button";

const PAGE_SIZE = 50;

const field =
  "rounded-lg border border-input bg-background px-3 py-1.5 text-sm";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    low?: string;
    c?: string;
    page?: string;
  }>;
}) {
  const ctx = await getCtx();
  const { q, low, c, page } = await searchParams;
  const categoryId = c && z.uuid().safeParse(c).success ? c : undefined;
  const pageNo = Math.min(10_000, Math.max(1, Math.floor(Number(page)) || 1));

  const [fetched, cats] = await Promise.all([
    listProducts(ctx, {
      q,
      lowStock: low === "1",
      categoryId,
      limit: PAGE_SIZE + 1,
      offset: (pageNo - 1) * PAGE_SIZE,
    }),
    listCategories(ctx),
  ]);

  const hasNext = fetched.length > PAGE_SIZE;
  const rows = fetched.slice(0, PAGE_SIZE);

  const link = (p: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (low === "1") sp.set("low", "1");
    if (categoryId) sp.set("c", categoryId);
    if (p > 1) sp.set("page", String(p));
    const s = sp.toString();
    return "/products" + (s ? "?" + s : "");
  };

  const catName = new Map(cats.map((x) => [x.id, x.name]));
  const owner = ctx.role === "owner";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <form className="flex flex-wrap items-center gap-2 text-sm">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search name or SKU"
            className={field}
          />
          <select name="c" defaultValue={categoryId ?? ""} className={field}>
            <option value="">All categories</option>
            {cats.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              name="low"
              value="1"
              defaultChecked={low === "1"}
            />{" "}
            Low stock
          </label>
          <Button type="submit" variant="outline" size="sm">
            Filter
          </Button>
        </form>
        <Link href="/products/new" className={buttonVariants()}>
          Add product
        </Link>
      </div>

      <table className="w-full text-sm">
        <thead className="text-left text-muted-foreground">
          <tr>
            <th className="py-2">Product</th>
            <th>Category</th>
            <th>Stock</th>
            <th>Price</th>
            {owner ? <th>Margin</th> : null}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((p) => (
            <tr key={p.id}>
              <td className="py-2">
                <Link className="underline" href={"/products/" + p.id}>
                  {p.sku} · {p.name}
                </Link>
              </td>
              <td className="text-muted-foreground">
                {p.categoryId ? (catName.get(p.categoryId) ?? "") : ""}
              </td>
              <td className={p.lowStock ? "font-medium text-destructive" : ""}>
                {p.stockOnHand}
              </td>
              <td>{formatMoney(p.sellPriceCents, p.currency)}</td>
              {owner ? (
                <td>
                  {"marginPercent" in p && p.marginPercent != null
                    ? p.marginPercent + "%"
                    : "–"}
                </td>
              ) : null}
            </tr>
          ))}
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={owner ? 5 : 4}
                className="py-3 text-muted-foreground"
              >
                No products.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>

      {pageNo > 1 || hasNext ? (
        <nav className="flex items-center justify-between text-sm">
          {pageNo > 1 ? (
            <Link className="underline" href={link(pageNo - 1)}>
              ← Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground">Page {pageNo}</span>
          {hasNext ? (
            <Link className="underline" href={link(pageNo + 1)}>
              Next →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  );
}
