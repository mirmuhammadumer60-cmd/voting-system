# Benchmark School Voting

## Connect Supabase

1. In Supabase, open **SQL Editor**, paste the contents of [`supabase/schema.sql`](./supabase/schema.sql), and run it. This creates the projects, voter roster, ballot and vote tables, row-level security policies, and the vote-submission function.
2. In the Supabase dashboard, open **Project Settings → API Keys** and copy the Project URL and publishable key into `.env`:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   ```
   `.env` is ignored by Git. Never put a `service_role` or secret key in this frontend app.
3. Add eligible students to `public.student_voters` using the Table Editor, or run a query like this in the SQL Editor after replacing the example value:
   ```sql
   insert into public.student_voters (gr_number)
   values ('REPLACE_WITH_A_STUDENT_GR_NUMBER');
   ```
4. Update the sample projects in `public.projects` using the Table Editor. The app displays active projects in `display_order`.
5. Restart the Vite server with `npm.cmd run dev`. The app loads projects from Supabase and submits votes through `public.submit_vote`.

The database function checks that a GR number is on the voter list, accepts one to three distinct active projects, and allows only one ballot per GR number. Ballot creation and its selected projects are written together.

**Identity limitation:** a GR number alone does not prove who is using it. Someone who knows another student's GR number could submit a ballot for them. This setup is suitable for wiring up and testing the app, but before a real election, add student authentication or a trusted one-time verification step and bind ballots to the verified identity.
