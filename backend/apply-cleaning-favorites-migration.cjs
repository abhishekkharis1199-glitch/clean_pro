require('dotenv').config()
const fs = require('node:fs')
const pg = require('pg')

async function main() {
  const client = new pg.Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME || 'cleanpro',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
  })
  await client.connect()
  await client.query(fs.readFileSync('../database/migrations/013_customer_favorite_cleaning_packages.sql', 'utf8'))
  await client.query(fs.readFileSync('../database/migrations/014_provider_cleaning_pricing.sql', 'utf8'))
  await client.query(fs.readFileSync('../database/migrations/015_provider_cleaning_cart.sql', 'utf8'))
  const result = await client.query(`
    SELECT count(*)::int AS favorite_rows
    FROM cleanpro.customer_favorite_cleaning_packages
  `)
  console.log(JSON.stringify(result.rows[0]))
  await client.end()
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
