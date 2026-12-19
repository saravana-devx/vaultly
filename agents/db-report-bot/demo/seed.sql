-- Demo data for the report agent. The reader's password comes from the environment (docker-compose.yml),
-- or from run.sh, which sets it through stdin.
\getenv reader_password REPORTS_READER_PASSWORD
CREATE TABLE orders (
  id       serial PRIMARY KEY,
  customer text NOT NULL,
  amount   numeric(10,2) NOT NULL,
  paid_at  date NOT NULL
);
INSERT INTO orders (customer, amount, paid_at)
SELECT (ARRAY['Acme','Globex','Initech','Umbrella','Hooli','Stark'])[1 + i % 6],
       50 + (i * 37) % 450,
       date '2026-07-01' + (i * 3) % 150
FROM generate_series(1, 240) AS i;

CREATE ROLE report_reader LOGIN PASSWORD :'reader_password';
GRANT SELECT ON orders TO report_reader;
