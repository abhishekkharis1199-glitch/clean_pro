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
  const migration = fs.readFileSync('../database/migrations/005_service_catalog_location_availability.sql', 'utf8')
  await client.query(migration)
  const result = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'cleanpro' AND table_name IN ('services', 'service_location_availability') ORDER BY table_name")
  console.log(JSON.stringify(result.rows))
  const counts = await client.query("SELECT (SELECT count(*) FROM cleanpro.services) AS services, (SELECT count(*) FROM cleanpro.service_location_availability) AS availability")
  console.log(JSON.stringify(counts.rows[0]))
  await client.end()
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
