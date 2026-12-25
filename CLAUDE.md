# Horror Sword: regras de trabalho

O README.md descreve o jogo, como rodar e a estrutura do código.

## Repositório

- Tudo vai sempre para https://github.com/fabianokunst/Horror-Sword-2, branch `main` (o usuário pediu isso de forma permanente: não precisa perguntar a cada envio). O projeto é editado em mais de um computador: o GitHub precisa ter sempre a versão mais nova.
- **Antes de editar:** o gancho `.claude/hooks/git-sync.mjs` (em `.claude/settings.json`, ao abrir a sessão e antes de cada pedido) busca o GitHub e atualiza a pasta só por fast-forward, sem mexer em mudanças locais. Leia o que ele reportar: se avisar de histórico divergente, falta de conexão ou atualização bloqueada, resolva (`git status`, `git pull --rebase`) ou avise o usuário **antes** de editar.
- **Ao concluir uma mudança:** rode `npm test`. Se falhar, corrija antes de dar a mudança por pronta. Depois, commit e `git push`.
- **Publicação:** cada push na `main` dispara `.github/workflows/deploy.yml`, que roda `npm run build` e publica `dist/` em https://fabianokunst.github.io/Horror-Sword-2/. O certo é Settings → Pages → Source em **GitHub Actions**. Enquanto estiver em "Deploy from a branch", o GitHub também publica o código-fonte cru a cada push (e ele não roda), por isso o workflow espera essa publicação terminar e publica o jogo compilado por cima. O workflow não roda o `npm test`: por isso ele é obrigatório antes do push.
- **Envio rejeitado** (outro computador enviou antes): `git pull --rebase` e depois `git push`. Nunca use `push --force`.
- Mensagem de commit em inglês: um título curto dizendo o que mudou para quem joga, com detalhes no corpo se precisar.
- `node_modules/`, `dist/` e `.claude/settings.local.json` ficam fora do git (`.gitignore`).
- Novo computador: `git clone https://github.com/fabianokunst/Horror-Sword-2.git`, `npm install`, e no clone `git config user.name "Fabiano Kunst"` e `git config user.email "192228443+fabianokunst@users.noreply.github.com"`.

## Várias sessões na mesma pasta

É comum haver mais de uma sessão do Claude aberta neste projeto ao mesmo tempo, cada uma editando arquivos.

- Mexa só nos arquivos da sua tarefa e faça commit só deles, com `git add <arquivos>` (nunca `git add -A` nem `git add .`). Se um deles tiver mudanças de outra sessão em andamento, espere ela terminar ou fale com o usuário.
- Não rode `git checkout -- .`, `git reset --hard`, `git stash` nem `git clean`: apagariam o trabalho das outras sessões.
