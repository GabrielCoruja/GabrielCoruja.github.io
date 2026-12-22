// Contato: começos de mensagem, cópia do endereço e a coruja espiando quem escreve.
(function () {
  'use strict';

  const { maquina } = window.Coruja;
  const EMAIL = 'gabridal96@gmail.com';
  const carta = document.getElementById('carta');
  const mensagem = document.getElementById('mensagem');
  const aviso = document.getElementById('contato-aviso');
  if (!carta) return;

  let comecoAtual = '';
  carta.querySelectorAll('[data-comeco]').forEach((botao) => botao.addEventListener('click', () => {
    // Troca só o começo e mantém o que a pessoa já escreveu depois dele.
    const resto = mensagem.value.startsWith(comecoAtual) ? mensagem.value.slice(comecoAtual.length) : mensagem.value;
    comecoAtual = botao.dataset.comeco;
    mensagem.value = comecoAtual + resto;
    mensagem.focus();
    mensagem.setSelectionRange(mensagem.value.length, mensagem.value.length);
  }));

  carta.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const corpo = mensagem.value.trim() || 'Oi, Gabriel!';
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Contato pelo site')}&body=${encodeURIComponent(corpo)}`;
    aviso.textContent = `Se o seu e-mail não abriu, escreva para ${EMAIL}.`;
  });

  document.getElementById('copiar-email').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      aviso.textContent = 'Endereço copiado.';
    } catch (e) {
      aviso.textContent = `Não consegui copiar. O endereço é ${EMAIL}.`;
    }
  });

  // ---------- A coruja espia ----------
  // Enquanto a pessoa escreve, ela se estica e acompanha a linha.
  mensagem.addEventListener('input', () => {
    const r = mensagem.getBoundingClientRect();
    const coluna = (mensagem.value.length * 9) % Math.max(60, r.width - 48);
    maquina?.olharPara(r.left + 24 + coluna, r.top + 40);
  });
  carta.addEventListener('submit', () => maquina?.expressar('contente', 1800));
})();
