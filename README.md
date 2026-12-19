# Benchmark School Voting

## Connect Supabase

1. In Supabase, open **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql), then [`supabase/project_catalog.sql`](./supabase/project_catalog.sql). The schema creates the vote and student-profile tables, configures row-level security, and installs the vote/admin functions. The catalog script imports project names and subjects for both campuses and permanently removes projects and vote records not in the supplied catalog. For an existing installation, run only `project_catalog.sql` once.
2. In the Supabase dashboard, open **Project Settings → API Keys** and copy the Project URL and publishable key into `.env`:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   ```
   `.env` is ignored by Git. Never put a `service_role` or secret key in this frontend app.
3. In Supabase **Authentication → Users**, create an account for each admin. Then grant the account admin access in SQL Editor (replace the email):
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'admin@example.com'
   on conflict do nothing;
   ```
   Only grant trusted accounts. The admin page requires this Supabase email/password account.
4. Restart the Vite server with `npm.cmd run dev`. Enter any GR number and student name to open **All Projects**; the name is saved in `public.student_profiles` and updated if entered differently later. Use the subject and campus selectors to filter projects. Each card shows its **Boys campus** or **Olevels Campus** tag. Clicking **Vote** saves immediately; clicking **Voted** removes it. Each GR number can have up to three active votes.
5. Open `/admin` directly in the browser to sign in, add projects with a subject and campus, and view vote totals. The totals refresh every five seconds and can be filtered by campus. Download the Excel workbook for an all-project overview plus separate **Boys Campus** and **Olevels Campus** sheets. No link to the admin route is shown in the student interface.

**Identity limitation:** a GR number is only an identifier, not authentication. Anyone who knows a GR number can change that GR number's saved name or votes. Use this setup for demos unless you add a trusted student sign-in or verification step. Production hosting must rewrite `/admin` to the app's `index.html` so the client-side route loads.
