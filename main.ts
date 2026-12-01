import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

process.umask(0o022);

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fixPerms(dir: string) {
  if (!existsSync(dir)) return;
  chmodSync(dir, 0o755);
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) fixPerms(p);
    else chmodSync(p, 0o644);
  }
}

mkdirSync(out, { recursive: true, mode: 0o755 });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
fixPerms(join(out, 'game'));

mkdirSync(join(out, 'screenshots'), { recursive: true, mode: 0o755 });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  fixPerms(join(out, 'screenshots'));
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossier = buildDossier(out, caps);
writeFileSync(join(out, 'dossier.json'), dossier, { mode: 0o644 });
chmodSync(join(out, 'dossier.json'), 0o644);
process.stdout.write(`emberfall: wrote dossier.json (${Buffer.byteLength(dossier)} bytes) to ${out}\n`);

