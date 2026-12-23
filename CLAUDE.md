# Horror Sword: regras de trabalho

O README.md descreve o jogo, como rodar e a estrutura do código.

## Repositório

- Tudo vai sempre para https://github.com/fabianokunst/Horror-Sword-2-, branch `main` (o usuário pediu isso de forma permanente: não precisa perguntar a cada envio).
- **Antes de editar:** `git fetch` e, se o repositório estiver à frente, `git pull --rebase`.
- **Ao concluir uma mudança:** rode `npm test`. Se falhar, corrija antes de dar a mudança por pronta. Depois, commit e `git push`.
- **Envio rejeitado** (outro computador enviou antes): `git pull --rebase` e depois `git push`. Nunca use `push --force`.
- Mensagem de commit em inglês: um título curto dizendo o que mudou para quem joga, com detalhes no corpo se precisar.
- `node_modules/`, `dist/` e `.claude/settings.local.json` ficam fora do git (`.gitignore`).

## Várias sessões na mesma pasta

É comum haver mais de uma sessão do Claude aberta neste projeto ao mesmo tempo, cada uma editando arquivos.

- Mexa só nos arquivos da sua tarefa e faça commit só deles, com `git add <arquivos>` (nunca `git add -A` nem `git add .`). Se um deles tiver mudanças de outra sessão em andamento, espere ela terminar ou fale com o usuário.
- Não rode `git checkout -- .`, `git reset --hard`, `git stash` nem `git clean`: apagariam o trabalho das outras sessões.
