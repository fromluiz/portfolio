// Manual only. The site and CI build from the last reviewed snapshot.
import { execFileSync } from 'node:child_process';
import { renameSync, writeFileSync } from 'node:fs';

const sshArgs = process.argv.slice(2);
if (!sshArgs.length) throw Error('Usage: npm run cv:refresh -- [-i identity_file] user@host');

const sql = String.raw`
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '4s';
-- Same counters as the bot's /metrics route. Count only accounts with command use.
SELECT json_build_object(
  'asOf', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  'messages', (SELECT sum(total_messages) FROM "Group"),
  'commands', sum(count),
  'commandAccounts', count(DISTINCT user_jid) FILTER (WHERE count > 0)
) FROM "CommandStat";
ROLLBACK;
\connect wsio
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '4s';
SELECT json_build_object(
  'profileViews', (SELECT count(*) FROM profile_views),
  'linkClicks', (SELECT count(*) FROM profile_link_clicks)
);
ROLLBACK;
`;

const output = execFileSync('ssh', [
  '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes', ...sshArgs,
  'runuser -u postgres -- psql -XqAt -v ON_ERROR_STOP=1 -d n9ne',
], { input: sql, encoding: 'utf8', timeout: 30000 });

const rows = output.trim().split('\n').map(line => JSON.parse(line));
if (rows.length !== 2) throw Error('Expected two aggregate results');
const [{ asOf, messages, commands, commandAccounts }, { profileViews, linkClicks }] = rows;
const counts = { messages, commands, commandAccounts, profileViews, linkClicks };
if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(asOf) || !Number.isFinite(Date.parse(asOf))
  || !Object.values(counts).every(n => Number.isSafeInteger(n) && n > 0)
  || commandAccounts > commands) {
  throw Error('Invalid or empty CV snapshot. Previous values kept.');
}
const file = new URL('../src/cv/metrics.json', import.meta.url);
const temp = new URL(file + '.tmp');
const data = JSON.stringify({ asOf, ...counts }, null, 2);
writeFileSync(temp, data + '\n');
renameSync(temp, file);
console.log(data);
