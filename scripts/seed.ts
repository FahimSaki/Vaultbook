/** Seeds a portable demo vault.  pnpm db:seed [--large]  (password: demo-password-123) */
process.env.DEPLOY_MODE ??= "portable";
process.env.DATA_DIR ??= "./.devdata";
process.env.MIGRATIONS_DIR ??= "./src/server/db/migrations";

async function main() {
  // dynamic imports: config.ts reads the env above when first loaded
  const { createVault, lockVault, getSession, markDirty } =
    await import("../src/server/portable/vault");
  const { seedShop } = await import("../src/server/seed/shop");

  const large = process.argv.includes("--large");
  await createVault("demo-password-123", "Demo Shop"); // recovery code ignored for a demo
  const s = getSession()!;
  const ctx = { userId: "owner", orgId: s.orgId, role: "owner" as const };
  try {
    console.log(`Seeded ${await seedShop(ctx)} products`);
    if (large) {
      const t0 = Date.now();
      await s.pg.query(
        `INSERT INTO products (org_id, sku, name, sell_price_cents, reorder_level)
         SELECT $1::uuid, 'BULK-' || lpad(g::text, 5, '0'), 'Bulk item ' || g,
                (1500 + (g * 37) % 60000) * 100, 5
         FROM generate_series(1, 5000) g`,
        [s.orgId],
      );
      await s.pg.query(
        `INSERT INTO stock_movements (org_id, product_id, type, qty, note, created_by, created_at)
         SELECT org_id, id, 'purchase'::movement_type, 500, 'Seed stock', 'seed', now() - interval '176 days'
         FROM products WHERE sku LIKE 'BULK-%'`,
      );
      await s.pg.query(
        `WITH p AS (SELECT id, row_number() OVER (ORDER BY sku) AS n FROM products WHERE sku LIKE 'BULK-%')
         INSERT INTO stock_movements (org_id, product_id, type, qty, note, created_by, created_at)
         SELECT $1::uuid, p.id, 'sale'::movement_type, -1, 'Seed sale', 'seed',
                now() - random() * interval '170 days'
         FROM generate_series(1, 100000) g JOIN p ON p.n = (g % 5000) + 1`,
        [s.orgId],
      );
      markDirty();
      console.log(
        `Large seed done in ${((Date.now() - t0) / 1000).toFixed(1)}s`,
      );
    }
  } finally {
    await lockVault(); // flushes and seals
  }
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  console.error("If a vault already exists, delete .devdata and rerun.");
  process.exit(1);
});
