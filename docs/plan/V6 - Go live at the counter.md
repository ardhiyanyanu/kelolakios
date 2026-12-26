# V6 - Go live at the counter

**Discarded for now (26 December 2026).** The app is deployed, but still in development. Do not do these steps unless this plan is taken up again.

**Goal:** the shop records real sales in the app, with backups that are known to work.

**You need:** V10 done, with its wildcard domain working.

## Step 6.1: The shop's own Tenant

- Create a Tenant for the shop with the script in [deployment.md](../deployment.md#create-a-tenant). The sandbox stays for practice.
- Add the shop's details, and a user for each person at the counter.

**Deliverable:** the shop's own address, without test data.

**Check:**
1. Sign in at the shop's address as the Owner and as a Kasir.
2. The shop sees none of the sandbox's data.

## Step 6.2: Backups

- Schedule database backups in Railway.
- Restore one backup into a separate database.
- Write the restore steps in `docs/deployment.md`.

**Deliverable:** a tested restore procedure.

**Check:**
1. See the backup schedule in the Railway dashboard.
2. Add a test item, take a backup, delete the test database copy and restore it by following the written steps. The item is there.

## Step 6.3: Real data

- Work in the shop's own Tenant, without test Sales.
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
