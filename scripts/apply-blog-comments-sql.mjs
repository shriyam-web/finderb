import { readFileSync } from 'fs';
import { Client } from 'pg';

function loadEnv() {
  for (const file of ['.env', '.env.local']) {
    try {
      for (const line of readFileSync(file, 'utf8').split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq === -1) continue;
        const key = trimmed.slice(0, eq).trim();
        let value = trimmed.slice(eq + 1).trim();
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        if (!process.env[key]) process.env[key] = value;
      }
    } catch {
      // ignore missing file
    }
  }
}

loadEnv();

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error('Missing DIRECT_URL or DATABASE_URL');
  process.exit(1);
}

const client = new Client({ connectionString });
await client.connect();

await client.query(readFileSync('supabase/blog_engagement.sql', 'utf8'));
await client.query(readFileSync('supabase/blog_comment_replies.sql', 'utf8'));
await client.query(`
  grant select, insert on public.blog_comments to anon, authenticated, service_role;
  grant select, insert, update on public.blog_ratings to anon, authenticated, service_role;
  notify pgrst, 'reload schema';
`);

const check = await client.query(`
  select column_name
  from information_schema.columns
  where table_schema = 'public' and table_name = 'blog_comments'
  order by ordinal_position
`);
const count = await client.query('select count(*)::int as n from public.blog_comments');
await client.end();

console.log(
  'blog_comments ready:',
  check.rows.map((row) => row.column_name).join(', '),
  '| rows',
  count.rows[0].n,
);
