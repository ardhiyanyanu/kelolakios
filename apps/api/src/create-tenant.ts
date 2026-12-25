import { runScript } from './run-script.js';

const [shortName, shopName, ownerUsername, host] = process.argv.slice(2);
if (!shortName || !shopName || !ownerUsername || !host) {
  console.error(
    'Usage: create-tenant <short name> "<shop name>" <Owner username> <address>\n' +
      'Example: create-tenant maju "Toko Maju" owner maju.kelolakios.ardhiyan.dev',
  );
  process.exit(1);
}

await runScript(async (tenants) => {
  const password = await tenants.create({
    shortName,
    shopName,
    ownerUsername,
    host,
  });
  console.log(`Created ${shopName} at ${host}.`);
  console.log(`Username: ${ownerUsername.trim().toLowerCase()}`);
  console.log(`Temporary password: ${password}`);
});
