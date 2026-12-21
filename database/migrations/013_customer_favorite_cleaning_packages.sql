CREATE TABLE IF NOT EXISTS cleanpro.customer_favorite_cleaning_packages (
    customer_id UUID NOT NULL REFERENCES cleanpro.users(id) ON DELETE CASCADE,
    package_id UUID NOT NULL REFERENCES cleanpro.cleaning_packages(id) ON DELETE CASCADE,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (customer_id, package_id)
);

CREATE INDEX IF NOT EXISTS customer_favorite_cleaning_packages_active_idx
    ON cleanpro.customer_favorite_cleaning_packages (customer_id)
    WHERE is_deleted=FALSE;
