// Contato: o e-mail abre no programa da pessoa, e o endereço fica à mão para quem não tem um configurado.
(function () {
  'use strict';

  const { maquina } = window.Coruja;
  const EMAIL = 'gabridal96@gmail.com';
  const falar = document.getElementById('falar');
  const aviso = document.getElementById('contato-aviso');
  if (!falar) return;

  falar.addEventListener('click', () => {
    maquina?.expressar('contente', 1800);
    aviso.textContent = `Se o seu e-mail não abriu, escreva para ${EMAIL}.`;
  });
  document.getElementById('copiar-email').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      aviso.textContent = 'Endereço copiado.';
      maquina?.expressar('contente', 1200);
    } catch (e) {
      aviso.textContent = `Não consegui copiar. O endereço é ${EMAIL}.`;
    }
  });
})();
