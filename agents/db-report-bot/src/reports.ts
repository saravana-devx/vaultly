import pg from "pg";

export interface Report {
  description: string;
  secret: string;
  sql: string;
}

export type Row = Record<string, unknown>;
export type QueryRunner = (databaseUrl: string, sql: string) => Promise<Row[]>;

/** The only reports that exist. The model picks a name; it never writes SQL. */
export const REPORTS: Record<string, Report> = {
  monthly_revenue: {
    description: "orders and revenue per month",
    secret: "REPORTS_DB_URL",
    sql: `SELECT to_char(date_trunc('month', paid_at), 'YYYY-MM') AS month, count(*)::int AS orders, sum(amount)::float AS revenue
          FROM orders GROUP BY 1 ORDER BY 1 LIMIT 50`,
  },
  top_customers: {
    description: "the five customers who spent the most",
    secret: "REPORTS_DB_URL",
    sql: `SELECT customer, count(*)::int AS orders, sum(amount)::float AS revenue
          FROM orders GROUP BY 1 ORDER BY revenue DESC LIMIT 5`,
  },
};

/** Adds up the number columns. Done here because a model gets sums wrong. */
export function totalsOf(rows: Row[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const row of rows)
    for (const [column, v] of Object.entries(row))
      if (typeof v === "number") totals[column] = (totals[column] ?? 0) + v;
  for (const c of Object.keys(totals))
    totals[c] = Math.round(totals[c]! * 100) / 100;
  return totals;
}

/** Runs one query in a session that cannot write. */
export const queryPostgres: QueryRunner = async (databaseUrl, sql) => {
  const db = new pg.Client({
    connectionString: databaseUrl,
    options: "-c default_transaction_read_only=on -c statement_timeout=5000",
    connectionTimeoutMillis: 5000,
  });
  await db.connect();
  try {
    return (await db.query(sql)).rows;
  } finally {
    await db.end();
  }
};

// What Postgres answers when a role is unknown or its password is wrong.
const LOGIN_REFUSED = new Set(["28P01", "28000"]);

/** Whether the database still accepts a login. Any other trouble is an error, not a "no". */
export async function logsIn(databaseUrl: string): Promise<boolean> {
  const db = new pg.Client({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 5000,
  });
  try {
    await db.connect();
    return true;
  } catch (e: any) {
    if (LOGIN_REFUSED.has(e?.code)) return false;
    throw new Error("could not reach the database");
  } finally {
    await db.end().catch(() => {});
  }
}
