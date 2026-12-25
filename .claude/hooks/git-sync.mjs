// Brings this checkout up to date with GitHub (origin) before work starts: at the start of each session
// (SessionStart) and before each request (UserPromptSubmit). The project is edited from several computers,
// so each session first pulls what the others pushed.
// Safe by design: fast-forward only, never touches uncommitted work (other sessions may be editing);
// anything it can't do is reported, not forced. Before a request it stays silent unless something happened.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const REPO = 'https://github.com/fabianokunst/Horror-Sword-2.git';
const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const git = (...args) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 20000 }).trim();
const errText = (e) => String(e.stderr || e.message || e).trim().split('\n')[0];

let event = 'SessionStart';
try { event = JSON.parse(fs.readFileSync(0, 'utf8')).hook_event_name || event; } catch { /* run by hand */ }
const quiet = event === 'UserPromptSubmit';

const notes = [];
let problem = false;
let news = false;

function report() {
  if (quiet && !problem && !news) process.exit(0);
  const tail = problem ? '\nResolva isso (ou avise o usuário) antes de editar o projeto.' : '';
  const when = quiet ? 'antes deste pedido' : 'no início da sessão';
  process.stdout.write(JSON.stringify({
    systemMessage: `GitHub: ${notes.join(' · ')}`,
    hookSpecificOutput: {
      hookEventName: event,
      additionalContext: `[sincronização com o GitHub ${when}]\n${notes.join('\n')}${tail}`,
    },
  }));
  process.exit(0);
}

try {
  git('rev-parse', '--git-dir');
} catch {
  notes.push(`esta pasta não é um repositório git: rode \`git clone ${REPO}\``);
  problem = true;
  report();
}

let upstream;
try {
  upstream = git('rev-parse', '--abbrev-ref', '@{u}');
} catch {
  notes.push('a branch atual não acompanha nenhuma branch do GitHub (esperado: origin/main)');
  problem = true;
  report();
}

// a rebase or merge left half done (by hand or by another session): don't add to it
const gitDir = git('rev-parse', '--absolute-git-dir');
if (['rebase-merge', 'rebase-apply', 'MERGE_HEAD'].some((f) => fs.existsSync(`${gitDir}/${f}`))) {
  notes.push('há um rebase/merge pela metade: termine-o (git status) antes de editar');
  problem = true;
  report();
}

let fetched = true;
try {
  git('fetch', '--quiet', 'origin');
} catch (e) {
  fetched = false;
  problem = true;
  notes.push(`não consegui falar com o GitHub (${errText(e)}): a pasta pode estar desatualizada`);
}

const [ahead, behind] = git('rev-list', '--left-right', '--count', `HEAD...${upstream}`).split(/\s+/).map(Number);

if (behind > 0) {
  const before = git('rev-parse', 'HEAD');
  try {
    git('merge', '--ff-only', '--quiet', upstream);
    news = true;
    const files = git('diff', '--name-only', before, 'HEAD').split('\n').filter(Boolean);
    notes.push(`atualizado: baixei ${behind} commit(s) novo(s) de ${upstream}`);
    if (files.length) notes.push(`arquivos que mudaram (releia antes de editar se já estavam no contexto): ${files.slice(0, 40).join(', ')}`);
  } catch (e) {
    problem = true;
    notes.push(ahead > 0
      ? `${upstream} tem ${behind} commit(s) novo(s) e esta pasta tem ${ahead} próprio(s): histórico divergiu, rode \`git pull --rebase\``
      : `${upstream} tem ${behind} commit(s) novo(s), mas não atualizei: mudanças locais nos mesmos arquivos (${errText(e)})`);
  }
} else if (fetched) {
  notes.push(`em dia com ${upstream}`);
}

if (ahead > 0 && behind === 0) {
  news = true;
  notes.push(`${ahead} commit(s) local(is) ainda não enviado(s): faça \`git push\``);
}

const dirty = git('status', '--porcelain').split('\n').filter(Boolean).length;
if (dirty > 0) notes.push(`${dirty} arquivo(s) com mudanças não commitadas (podem ser de outra sessão em andamento)`);

report();
