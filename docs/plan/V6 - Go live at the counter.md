# V6 - Go live at the counter

**Goal:** the shop records real sales in the app, with backups that are known to work.

**You need:**
- a domain you own, such as `kelolakios.id`, with access to its DNS records;
- a Google Cloud account, to create the Google sign-in credentials.

Clerk production needs both. See [Clerk's production guide](https://clerk.com/docs/guides/development/deployment/production).

## Step 6.1: Domain and production sign-in

- Point the domain to Railway.
- Create the Clerk production instance with your own Google credentials.
- Turn on invitation-only sign-up. Check the plan it requires in the Clerk dashboard before paying for anything. The API refuses unknown users either way.

**Deliverable:** the app on your domain, using production keys.

**Check:**
1. Sign in on your domain as the Owner.
2. Try another Google account. It is refused.

## Step 6.2: Backups

- Schedule database backups in Railway.
- Restore one backup into a separate database.
- Write the restore steps in `docs/deployment.md`.

**Deliverable:** a tested restore procedure.

**Check:**
1. See the backup schedule in the Railway dashboard.
2. Add a test item, take a backup, delete the test database copy and restore it by following the written steps. The item is there.

## Step 6.3: Real data

- Start from an empty production database, without test Sales.
- Enter the whole price list.

**Deliverable:** a production price list.

**Check:**
1. Compare each price in the app with your paper price list.

## Step 6.4: Trial days

- Use the app for three working days, keeping your current method beside it.
- Write down every problem.
- Decide what to do during an internet outage: note Sales on paper and enter them later.

**Deliverable:** a problem list, with the serious ones fixed.

**Check:**
1. For each day, the app's Sales total and cash difference match your own count.
2. You decide to stop using the old method.

## Done when

The shop relies on the app for counter Sales.
