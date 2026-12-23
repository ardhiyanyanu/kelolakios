# V2 - Sign-in and first deploy

**Goal:** only the Owner can sign in, on your computer and on Railway.

**You need:**
- a Clerk account and application, with Google as the only sign-in method;
- a Railway account on the Hobby plan;
- the Owner's Google email address.

Put keys in `.env` files and Railway variables. Keep them out of git and out of chat.

This plan uses Clerk development keys. V6 changes to production keys before real data is entered.

## Step 2.1: Sign-in

- Add the `auth` module: Tenants, users, and a guard for the whole app that verifies the Clerk session.
- Add a seed command that creates the Tenant and the Owner from an email address.
- The API accepts only users it has on record, whatever Clerk allows.
- Add the sign-in page and the menu in Indonesian, as in [design.md](../design.md), for PC and phone.
- Make the web app installable as a PWA.

**Deliverable:** a signed-in Owner sees the main menu.

**Check:**
1. Run the seed command with the Owner's email, then sign in with that Google account. The main menu appears.
2. Sign out, then sign in with a different Google account. Access is refused with a message in Indonesian.
3. Open an API address other than `/health` in a private window. It is refused.
4. In Chrome, install the app from the address bar. It opens in its own window.

## Step 2.2: Tenant separation

- Add the Tenant ID decorator in `common`, used by every later controller.
- Add an automated test with two Tenants, showing that one cannot read the other's data.

**Deliverable:** a test that guards Tenant separation, and a pattern for later modules to copy.

**Check:**
1. Run `pnpm test`. The Tenant separation test passes.
2. Ask to see the test with the Tenant filter removed. It fails.

## Step 2.3: Deploy to Railway

- Create the API, web and PostgreSQL services, in the Singapore region.
- Deploy on merge to `main`, running migrations before the new API starts.
- Write the setup and variable names in `docs/deployment.md`.

**Deliverable:** a public web address that runs the app.

**Check:**
1. Open the Railway web address on the shop computer and sign in as the Owner.
2. In the Railway dashboard, confirm that the services show the Singapore region.
3. Merge a small wording change. It appears on the site with no manual step.

## Done when

The Owner can sign in on Railway and another Google account cannot.
