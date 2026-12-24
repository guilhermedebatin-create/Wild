---
description: Diretrizes permanentes de entrega Git e fluxo de validação para Wild Waters • Filgaia.
---

# Regras do Workspace — Wild Waters • Filgaia

## Entrega Automática no GitHub
- Ao concluir e validar qualquer alteração de código neste repositório (`node --check` e testes/validação visual aplicáveis), **sempre** execute `git add`, `git commit` (mensagem descritiva no padrão convencional `feat:`/`fix:`) e `git push origin main` automaticamente antes de encerrar a resposta.
- Nunca deixe trabalho concluído e validado apenas localmente na VM sem enviar ao remoto, mesmo após compactação de conversa ou em novas sessões.
- Antes do `push`, rode `gh auth status` se necessário para garantir o helper de credenciais configurado e confira `git status -sb` para não incluir arquivos temporários/scratch fora do projeto.
