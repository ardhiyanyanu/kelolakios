import { runScript } from './run-script.js';

const [shortName, ownerUsername] = process.argv.slice(2);
if (!shortName) {
  console.error('Usage: reset-owner-password <short name> [<Owner username>]');
  process.exit(1);
}

await runScript(async (tenants) => {
  const { username, password } = await tenants.resetOwnerPassword(
    shortName,
    ownerUsername,
  );
  console.log(`Username: ${username}`);
  console.log(`Temporary password: ${password}`);
});
