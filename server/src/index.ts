// server/src/index.ts
import express, { Request, Response } from 'express';
import cors from 'cors';
import { Pool } from 'pg';
import { parsePropertyQuery } from './validation';

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Health check
app.get('/health', async (_req: Request, res: Response) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'healthy', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'unhealthy', error: (err as Error).message });
  }
});

// API Routes
app.get('/api/properties', async (req: Request, res: Response) => {
  const parsed = parsePropertyQuery(req.query);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  const { minPrice, propertyType } = parsed.value;
  let query = 'SELECT * FROM properties WHERE 1=1';
  const values: unknown[] = [];

  if (minPrice !== undefined) {
    values.push(minPrice);
    query += ` AND price >= $${values.length}`;
  }

  if (propertyType) {
    values.push(propertyType);
    query += ` AND property_type = $${values.length}`;
  }

  query += ' ORDER BY price DESC';

  try {
    const result = await pool.query(query, values);
    const properties = result.rows.map(row => ({
      id: row.id,
      title: row.title,
      price: row.price,
      bedrooms: row.bedrooms,
      bathrooms: parseFloat(row.bathrooms),
      squareFeet: row.square_feet,
      imageUrl: row.image_url,
      imageAlt: row.image_alt,
      propertyType: row.property_type,
      address: {
        street: row.street,
        city: row.city,
        state: row.state,
        zipCode: row.zip_code,
      },
    }));
    res.json(properties);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' }); // don't leak DB details
  }
});

app.get('/api/sponsors', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM sponsors LIMIT 1');
    if (result.rows.length === 0) {
      res.status(404).json({ message: 'No sponsor available' });
      return;
    }

    const row = result.rows[0];
    res.json({
      id: row.id,
      businessName: row.business_name,
      headline: row.headline,
      ctaText: row.cta_text,
      targetUrl: row.target_url,
      logoUrl: row.logo_url,
      logoAlt: row.logo_alt,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' }); // don't leak DB details
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
