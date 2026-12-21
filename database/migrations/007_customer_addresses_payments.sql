CREATE SCHEMA IF NOT EXISTS cleanpro;
SET search_path TO cleanpro, public;

CREATE TABLE IF NOT EXISTS cleanpro.customer_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES cleanpro.users(id) ON DELETE CASCADE,
    label TEXT NOT NULL CHECK (length(trim(label)) > 0),
    address_line TEXT NOT NULL CHECK (length(trim(address_line)) > 0),
    address_line_two TEXT,
    city TEXT NOT NULL CHECK (length(trim(city)) > 0),
    state TEXT,
    postal_code TEXT,
    country TEXT NOT NULL DEFAULT 'India',
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS customer_addresses_user_default_idx
    ON cleanpro.customer_addresses (user_id, is_default);

CREATE TABLE IF NOT EXISTS cleanpro.customer_payment_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES cleanpro.users(id) ON DELETE CASCADE,
    card_brand TEXT NOT NULL CHECK (length(trim(card_brand)) > 0),
    cardholder_name TEXT NOT NULL,
    last_four TEXT NOT NULL CHECK (last_four ~ '^[0-9]{4}$'),
    expiry_month SMALLINT NOT NULL CHECK (expiry_month BETWEEN 1 AND 12),
    expiry_year SMALLINT NOT NULL CHECK (expiry_year BETWEEN 2026 AND 2100),
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS customer_payment_methods_user_default_idx
    ON cleanpro.customer_payment_methods (user_id, is_default);

INSERT INTO cleanpro.customer_addresses
    (user_id, label, address_line, address_line_two, city, state, postal_code, country, is_default)
SELECT u.id, 'Home', 'Green Valley Apartments', 'Flat 402, 12th Main',
       'Bengaluru', 'Karnataka', '560001', 'India', TRUE
FROM cleanpro.users u
WHERE u.role = 'customer'
  AND NOT EXISTS (
      SELECT 1 FROM cleanpro.customer_addresses a WHERE a.user_id = u.id
  );

INSERT INTO cleanpro.customer_payment_methods
    (user_id, card_brand, cardholder_name, last_four, expiry_month, expiry_year, is_default)
SELECT u.id, 'Visa', trim(u.first_name || ' ' || u.last_name),
       '4242', 12, 2029, TRUE
FROM cleanpro.users u
WHERE u.role = 'customer'
  AND NOT EXISTS (
      SELECT 1 FROM cleanpro.customer_payment_methods p WHERE p.user_id = u.id
  );
