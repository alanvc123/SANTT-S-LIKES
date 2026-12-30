const form = document.querySelector("#requestForm");
const idInput = document.querySelector("#playerId");
const nicknameInput = document.querySelector("#nickname");
const feedback = document.querySelector("#feedback");
const submitBtn = document.querySelector("#submitBtn");
const rankingList = document.querySelector("#rankingList");

async function loadRanking() {
  rankingList.innerHTML = '<div class="empty">Atualizando…</div>';
  try {
    const response = await fetch("/api/ranking");
    const data = await response.json();
    if (!response.ok) throw new Error(data.erro || "Não foi possível carregar.");
    if (!data.ranking.length) {
      rankingList.innerHTML = '<div class="empty">Ainda não há jogadores no ranking. Seja o primeiro a solicitar apoio!</div>';
      return;
    }
    rankingList.innerHTML = data.ranking.map((p, index) => `
      <div class="rank-row">
        <div class="rank-num">#${index + 1}</div>
        <div><div class="rank-name">${escapeHtml(p.nickname || "Jogador")}</div><span class="rank-id">ID ${escapeHtml(p.id)}</span></div>
        <div class="rank-likes">${Number(p.likesComunidade).toLocaleString("pt-BR")}<small>APOIOS COMUNITÁRIOS</small></div>
      </div>`).join("");
  } catch (error) {
    rankingList.innerHTML = `<div class="empty">${escapeHtml(error.message)}</div>`;
  }
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  const id = idInput.value.trim();
  const nickname = nicknameInput.value.trim();
  feedback.className = "feedback";
  feedback.textContent = "";
  submitBtn.disabled = true;
  submitBtn.textContent = "Enviando solicitação…";
  try {
    const response = await fetch("/api/solicitar", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({id, nickname})
    });
    const data = await response.json();
    if (!response.ok) {
      let message = data.erro || "Não foi possível registrar.";
      if (data.minutosRestantes) message += ` Tente novamente em aproximadamente ${data.minutosRestantes} minuto(s).`;
      throw new Error(message);
    }
    feedback.textContent = "Solicitação registrada! Lembre-se: ela fica no painel comunitário e não altera os likes do jogo.";
    form.reset();
    await loadRanking();
  } catch (error) {
    feedback.className = "feedback error";
    feedback.textContent = error.message;
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Solicitar 200 likes <span>→</span>';
  }
});
document.querySelector("#refresh").addEventListener("click", loadRanking);
loadRanking();
