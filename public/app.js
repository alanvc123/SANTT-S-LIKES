const form = document.getElementById("requestForm");
const idInput = document.getElementById("playerId");
const nicknameInput = document.getElementById("nickname");
const submitBtn = document.getElementById("submitBtn");
const feedback = document.getElementById("feedback");
const rankingList = document.getElementById("rankingList");

async function loadRanking() {
  rankingList.innerHTML = '<div class="empty">Carregando ranking…</div>';
  try {
    const response = await fetch("/api/ranking");
    if (!response.ok) throw new Error("Falha ao carregar");
    const data = await response.json();
    const players = Array.isArray(data) ? data : data.ranking || data.players || [];
    if (!players.length) {
      rankingList.innerHTML = '<div class="empty">Ainda não há jogadores no ranking.</div>';
      return;
    }
    rankingList.innerHTML = players.map((player, index) => `
      <div class="empty">
        <strong>#${index + 1} ${escapeHTML(player.nickname || player.name || "Jogador")}</strong><br>
        ID: ${escapeHTML(player.playerId || player.id || "—")}
      </div>
    `).join("");
  } catch {
    rankingList.innerHTML = '<div class="empty">Não foi possível carregar o ranking agora.</div>';
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[char]);
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const playerId = idInput.value.trim();
  const nickname = nicknameInput.value.trim();

  if (!/^\d+$/.test(playerId)) {
    feedback.textContent = "Digite um ID válido, usando somente números.";
    return;
  }

  submitBtn.disabled = true;
  feedback.textContent = "Enviando solicitação…";

  try {
    const response = await fetch("/api/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId, nickname })
    });
    const result = await response.json();

    if (!response.ok) throw new Error(result.message || result.error || "Não foi possível registrar.");

    feedback.textContent = result.message || "Solicitação registrada com sucesso!";
    form.reset();
    loadRanking();
  } catch (error) {
    feedback.textContent = error.message || "Erro ao enviar. Tente novamente.";
  } finally {
    submitBtn.disabled = false;
  }
});

document.getElementById("refresh").addEventListener("click", loadRanking);
loadRanking();
