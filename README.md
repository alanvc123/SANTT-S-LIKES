# SANTT'S Likes Comunidade

Painel funcional para registrar solicitações comunitárias, aplicar intervalo de 2 horas por ID e exibir ranking de apoios comunitários.

**Limite técnico importante:** o projeto não envia likes ao Free Fire e não acessa servidores da Garena. A API fornecida originalmente apenas mantinha uma contagem local. Este projeto preserva essa distinção e não apresenta solicitações como likes entregues no jogo.

## Requisitos
- Node.js 18 ou superior
- npm

## Instalação
```bash
npm install
```

## Executar
```bash
npm start
```
Acesse `http://localhost:3000`.

O banco SQLite (`data.sqlite`) é criado automaticamente na primeira execução.

## Administração
Defina uma chave antes de iniciar o servidor:

Linux/macOS:
```bash
ADMIN_KEY="uma-chave-forte" npm start
```

PowerShell:
```powershell
$env:ADMIN_KEY="uma-chave-forte"
npm start
```

Adicionar apoios comunitários manualmente:
```bash
curl -X POST http://localhost:3000/api/admin/perfis/123456789/likes \
  -H "Content-Type: application/json" \
  -H "x-admin-key: uma-chave-forte" \
  -d '{"quantidade":25}'
```

Ver solicitações:
```bash
curl http://localhost:3000/api/admin/solicitacoes \
  -H "x-admin-key: uma-chave-forte"
```

## Rotas
- `GET /api/health`
- `GET /api/perfis/:id`
- `POST /api/solicitar` — body `{ "id": "123456789", "nickname": "Jogador" }`
- `GET /api/ranking`
- `POST /api/admin/perfis/:id/likes` — requer `x-admin-key`
- `GET /api/admin/solicitacoes` — requer `x-admin-key`

O intervalo de duas horas é aplicado no servidor e persiste após reinicializações.
