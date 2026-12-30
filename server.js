const express = require("express");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_KEY = process.env.ADMIN_KEY || "troque-esta-chave";
const db = new Database(path.join(__dirname, "data.sqlite"));

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));
app.disable("x-powered-by");

db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    nickname TEXT NOT NULL DEFAULT '',
    community_likes INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_requests_player_created
    ON requests(player_id, created_at);
`);

const now = () => new Date().toISOString();
const cleanId = (value) => String(value || "").trim();

function validPlayerId(id) {
  return /^[0-9]{5,20}$/.test(id);
}

function getProfile(id) {
  return db.prepare("SELECT * FROM profiles WHERE id = ?").get(id);
}

function ensureProfile(id, nickname = "") {
  const stamp = now();
  db.prepare(`
    INSERT INTO profiles (id, nickname, community_likes, created_at, updated_at)
    VALUES (?, ?, 0, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      nickname = CASE WHEN excluded.nickname <> '' THEN excluded.nickname ELSE profiles.nickname END,
      updated_at = excluded.updated_at
  `).run(id, nickname, stamp, stamp);
  return getProfile(id);
}

function publicProfile(row) {
  return {
    id: row.id,
    nickname: row.nickname,
    likesComunidade: row.community_likes,
    atualizadoEm: row.updated_at
  };
}

function adminOnly(req, res, next) {
  const key = req.get("x-admin-key");
  if (!key || key !== ADMIN_KEY || ADMIN_KEY === "troque-esta-chave") {
    return res.status(403).json({ erro: "Acesso administrativo não autorizado. Configure ADMIN_KEY." });
  }
  next();
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", servico: "FF Likes Comunidade", envioAoJogo: false });
});

app.get("/api/perfis/:id", (req, res) => {
  const id = cleanId(req.params.id);
  if (!validPlayerId(id)) return res.status(400).json({ erro: "ID inválido. Use de 5 a 20 números." });
  const profile = getProfile(id);
  if (!profile) return res.status(404).json({ erro: "Perfil ainda não cadastrado na comunidade." });
  res.json(publicProfile(profile));
});

// A solicitação registra apoio na comunidade. Não altera os likes do jogo.
app.post("/api/solicitar", (req, res) => {
  const id = cleanId(req.body?.id);
  const nickname = String(req.body?.nickname || "").trim().slice(0, 24);
  if (!validPlayerId(id)) return res.status(400).json({ erro: "Informe um ID válido (5 a 20 números)." });

  const previous = db.prepare(`
    SELECT created_at FROM requests WHERE player_id = ?
    ORDER BY id DESC LIMIT 1
  `).get(id);

  if (previous) {
    const elapsed = Date.now() - new Date(previous.created_at).getTime();
    const wait = 2 * 60 * 60 * 1000 - elapsed;
    if (wait > 0) {
      const minutes = Math.ceil(wait / 60000);
      return res.status(429).json({
        erro: "Este ID já fez uma solicitação recentemente.",
        minutosRestantes: minutes,
        proximaSolicitacao: new Date(Date.now() + wait).toISOString()
      });
    }
  }

  const stamp = now();
  const create = db.transaction(() => {
    ensureProfile(id, nickname);
    db.prepare("INSERT INTO requests (player_id, quantity, created_at) VALUES (?, 200, ?)").run(id, stamp);
  });
  create();

  res.status(201).json({
    sucesso: true,
    id,
    quantidadeSolicitada: 200,
    intervaloHoras: 2,
    mensagem: "Solicitação registrada no painel comunitário. Isso não envia likes ao Free Fire."
  });
});

app.get("/api/ranking", (_req, res) => {
  const ranking = db.prepare(`
    SELECT id, nickname, community_likes AS likesComunidade, updated_at AS atualizadoEm
    FROM profiles ORDER BY community_likes DESC, updated_at DESC LIMIT 100
  `).all();
  res.json({ total: ranking.length, ranking });
});

// A contagem comunitária só pode ser atualizada pelo administrador.
app.post("/api/admin/perfis/:id/likes", adminOnly, (req, res) => {
  const id = cleanId(req.params.id);
  const quantidade = Number(req.body?.quantidade);
  if (!validPlayerId(id)) return res.status(400).json({ erro: "ID inválido." });
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 200) {
    return res.status(400).json({ erro: "Quantidade inválida (1 a 200)." });
  }
  const profile = ensureProfile(id, "");
  db.prepare("UPDATE profiles SET community_likes = community_likes + ?, updated_at = ? WHERE id = ?")
    .run(quantidade, now(), id);
  res.status(201).json(publicProfile(getProfile(profile.id)));
});

app.get("/api/admin/solicitacoes", adminOnly, (_req, res) => {
  const rows = db.prepare(`
    SELECT id, player_id AS idJogador, quantity AS quantidade, created_at AS criadoEm
    FROM requests ORDER BY id DESC LIMIT 200
  `).all();
  res.json({ solicitacoes: rows });
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => console.log(`FF Likes Comunidade ativo em http://localhost:${PORT}`));
