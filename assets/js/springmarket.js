// Painel do SpringMarket: cada luz é uma combinação de rota e perfil.
(function () {
  'use strict';

  const { criar, http, movimentoReduzido } = window.Coruja;
  const { PERFIS, ROTAS, criarApi } = window.Regras.springmarket;
  const quadro = document.querySelector('#acesso .acesso__quadro');
  const resultado = document.querySelector('#acesso .acesso__resultado');
  if (!quadro) return;

  const api = criarApi();
  const NOMES = { anonimo: 'Sem login', USER: 'USER', MANAGER: 'MANAGER', ADMIN: 'ADMIN' };
  const QUEM = {
    anonimo: 'Alguém sem login', USER: 'Um cliente (USER)', MANAGER: 'Uma gerente (MANAGER)', ADMIN: 'Uma administradora (ADMIN)',
  };
  const PARADAS = ['Filtro JWT', 'Permissão', 'Controller', 'Service', 'Banco'];
  const luzes = new Map();
  let escolhida = null;

  const classeDa = (status) => (status < 300 ? 'ok' : status === 403 ? 'nao' : 'atencao');

  // Frase para quem contrata: o que a pessoa tentou e o que aconteceu.
  function explicar(rota, r) {
    const tentou = `${QUEM[r.perfil]} tentou ${rota.resumo}.`;
    if (rota.id === 'criar-usuario' && r.status === 201) {
      return r.perfil === 'ADMIN'
        ? 'Uma administradora cadastrou uma gerente. Só quem é ADMIN pode escolher o perfil dos outros.'
        : 'O cadastro pediu perfil de administrador, mas a API gravou como usuário comum. Ninguém se promove sozinho.';
    }
    if (r.etapa === 1) return `${tentou} Sem login, a porta nem abre.`;
    if (r.etapa === 2) return `${tentou} O perfil não tem acesso, então a API recusou sem tocar nos dados.`;
    if (r.status === 404) return `${tentou} Ele ainda não existe. Cadastre um produto e tente de novo.`;
    if (r.status === 409) return `${tentou} Esse nome já existe, e a API não deixou repetir.`;
    return `${tentou} O perfil tem acesso, e a API respondeu.`;
  }

  // A mesma coisa para quem programa: em que ponto da cadeia a requisição parou.
  function detalhar(rota, r) {
    if (rota.id === 'criar-usuario' && r.status === 201 && r.perfil !== 'ADMIN') return 'O corpo pede role ADMIN. O controller ignora: em cadastro público, resolveRole() devolve sempre USER.';
    if (r.etapa === 1) return 'Parou na SecurityFilterChain: anyRequest().authenticated() e nenhum token no cabeçalho.';
    if (r.etapa === 2) return `Parou no @PreAuthorize, que exige ${rota.acesso.join(' ou ').replace('MANAGER ou ADMIN', 'ADMIN ou MANAGER')}. O ManagerException devolve 403.`;
    if (r.status === 404) return 'O service lançou NotFoundException, e o @RestControllerAdvice transformou em 404.';
    if (r.status === 409) return 'O banco recusou a chave única, e a DataIntegrityViolationException virou 409.';
    return 'Passou pelo filtro e pela permissão. O controller chamou o service, que respondeu com o repositório.';
  }

  function mostrar(rota, r) {
    const paradas = criar('ol', { classe: 'trajeto' }, ...PARADAS.map((nome, i) => {
      const n = i + 1;
      const parou = r.status >= 400 && (r.etapa < 5 ? n === r.etapa : n === (r.status === 404 ? 4 : 5));
      const passou = !parou && n <= (r.status === 404 ? 4 : r.etapa);
      return criar('li', { classe: `trajeto__parada${passou ? ' trajeto__parada--passou' : ''}${parou ? ' trajeto__parada--parou' : ''}`, style: `--n:${i}` },
        criar('span', {}, nome), criar('span', { classe: 'so-leitor' }, parou ? ' (parou aqui)' : passou ? ' (passou)' : ' (não chegou)'));
    }));
    if (!movimentoReduzido.matches) paradas.classList.add('trajeto--andando');
    resultado.replaceChildren(
      criar('p', { classe: 'acesso__status' },
        criar('span', { classe: `lampada lampada--${classeDa(r.status)}` }, String(r.status)),
        criar('strong', {}, `${rota.metodo} ${rota.rota}`), criar('span', { classe: 'apagado' }, NOMES[r.perfil])),
      paradas,
      criar('p', { classe: 'acesso__frase para-contrata' }, explicar(rota, r)),
      criar('p', { classe: 'acesso__frase para-programa' }, detalhar(rota, r)),
      http(r, { cabecalho: r.perfil === 'anonimo' ? null : `Authorization: Bearer <token de ${r.perfil}>` }),
    );
  }

  function atualizarLuzes() {
    luzes.forEach((luz, chave) => {
      const [id, perfil] = chave.split('|');
      const status = api.prever(id, perfil);
      const rota = ROTAS.find((r) => r.id === id);
      luz.className = `lampada lampada--${classeDa(status)}`;
      luz.textContent = status;
      luz.setAttribute('aria-label', `${NOMES[perfil]}, ${rota.metodo} ${rota.rota}, resposta ${status}`);
      luz.setAttribute('aria-pressed', String(chave === escolhida));
    });
  }

  function chamar(rota, perfil) {
    escolhida = `${rota.id}|${perfil}`;
    mostrar(rota, api.chamar(rota.id, perfil));
    atualizarLuzes();
  }

  const cabeca = criar('thead', {}, criar('tr', {}, criar('th', { scope: 'col' }, 'Rota'), ...PERFIS.map((p) => criar('th', { scope: 'col' }, NOMES[p]))));
  const grupos = [...new Set(ROTAS.map((r) => r.grupo))].map((grupo) => criar('tbody', {}, ...ROTAS.filter((r) => r.grupo === grupo).map((rota) => (
    criar('tr', {},
      criar('th', { scope: 'row' }, criar('span', { classe: 'metodo' }, rota.metodo), ' ', criar('span', { classe: 'rota' }, rota.rota)),
      ...PERFIS.map((perfil) => {
        const luz = criar('button', { type: 'button' });
        luz.addEventListener('click', () => {
          chamar(rota, perfil);
          // Em tela estreita a resposta fica abaixo do quadro: traz para dentro da tela.
          if (matchMedia('(max-width: 980px)').matches) resultado.scrollIntoView({ block: 'nearest', behavior: movimentoReduzido.matches ? 'auto' : 'smooth' });
        });
        luzes.set(`${rota.id}|${perfil}`, luz);
        return criar('td', {}, luz);
      }))
  ))));
  const zerar = criar('button', { type: 'button', classe: 'botao botao--vidro botao--menor' }, 'Restaurar os dados de exemplo');
  zerar.addEventListener('click', () => { api.zerar(); chamar(ROTAS.find((r) => r.id === 'listar-produtos'), 'MANAGER'); });
  quadro.append(criar('table', {}, criar('caption', { classe: 'so-leitor' }, 'Resposta de cada rota para cada perfil'), cabeca, ...grupos), zerar);

  chamar(ROTAS.find((r) => r.id === 'listar-produtos'), 'MANAGER');
})();
