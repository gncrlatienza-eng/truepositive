"""SQL that turns Row-Level Security on (or off) for every table in `public`.

Supabase exposes every public-schema table through its auto-generated Data
API (PostgREST). With RLS off, anyone holding the project URL and the anon key
can read and write those tables. TruePositive never uses that API: the backend
connects straight to Postgres as the table owner, and an owner (and Supabase's
`postgres` role) bypasses RLS unless it is FORCEd. So enabling RLS with no
policies closes the Data API (anon/authenticated see nothing) and changes
nothing for the app.

Shared by migration 0018 and its test so the two cannot drift. Run the same
ENABLE_RLS_SQL in the Supabase SQL editor to fix an existing project without
waiting for a deploy. New tables are not covered automatically: a migration
that adds a table must enable RLS on it too.
"""

# Only tables the connected role owns: ALTER TABLE needs ownership, and a
# table in `public` owned by something else (e.g. an extension's
# spatial_ref_sys) would otherwise abort the whole migration.
_TEMPLATE = """
DO $$
DECLARE
    t record;
BEGIN
    FOR t IN
        SELECT tablename FROM pg_tables
        WHERE schemaname = 'public' AND tableowner = current_user
    LOOP
        EXECUTE format('ALTER TABLE public.%I {action} ROW LEVEL SECURITY', t.tablename);
    END LOOP;
END
$$;
"""

ENABLE_RLS_SQL = _TEMPLATE.replace("{action}", "ENABLE")
DISABLE_RLS_SQL = _TEMPLATE.replace("{action}", "DISABLE")
