/*
  Regras dos Eventos Culturais reproduzidas no navegador.
  Origem: github.com/GabrielCoruja/cultural-events (EventCreateDto, EventService e DatabaseSeeder).
*/
(function (exportar) {
  'use strict';

  const CATEGORIAS = ['Música', 'Teatro', 'Dança', 'Cinema', 'Literatura', 'Artes Visuais']
    .map((name, i) => ({ id: i + 1, name }));

  // Os seis eventos de exemplo, com data contada a partir de hoje, como no DatabaseSeeder.
  const EXEMPLOS = [
    { name: 'Show de Jazz', description: 'Show de Jazz com músicos locais', dias: 20, location: 'Teatro Municipal', categoryIds: [1, 3] },
    { name: 'Espetáculo de Ballet', description: 'Espetáculo de Ballet com a Cia. de Dança de São Paulo', dias: 30, location: 'Teatro Municipal', categoryIds: [2, 3] },
    { name: 'Exibição de Filme', description: "Exibição do filme 'Cidade de Deus'", dias: 40, location: 'Cineclube', categoryIds: [4] },
    { name: 'Sarau de Poesia', description: 'Sarau de Poesia com poetas locais', dias: 50, location: 'Biblioteca Municipal', categoryIds: [5] },
    { name: 'Exposição de Pintura', description: 'Exposição de Pintura com artistas locais', dias: 60, location: 'Galeria de Arte', categoryIds: [6] },
    { name: 'Show de Rock', description: 'Show de Rock com bandas locais', dias: 70, location: 'Praça Central', categoryIds: [1] },
  ];

  const somarDias = (data, dias) => new Date(data.getFullYear(), data.getMonth(), data.getDate() + dias, 20, 0);

  // Bean Validation do EventCreateDto: mesmas condições e mesmas mensagens da API.
  function validar({ name, eventDate, location, categoryIds }, agora = new Date()) {
    const erros = {};
    if (!name || !name.trim()) erros.name = 'Name is Required';
    else if (name.length < 3) erros.name = 'Name must have at least 3 characters';
    if (eventDate && !(eventDate > agora)) erros.eventDate = 'Event date must be in the future';
    if (!location || !location.trim()) erros.location = 'Location is required';
    if (!categoryIds || categoryIds.length < 1) erros.categoryIds = 'At least one category must be provided';
    return erros;
  }

  function criarAgenda(hoje = new Date()) {
    const eventos = EXEMPLOS.map(({ dias, ...e }, i) => ({ id: i + 1, ...e, eventDate: somarDias(hoje, dias) }));
    return {
      listar: () => eventos.slice(),
      porCategoria: (id) => eventos.filter((e) => e.categoryIds.includes(id)),
      criar(dados, agora = new Date()) {
        const erros = validar(dados, agora);
        if (Object.keys(erros).length) return { status: 400, resposta: { errors: erros } };
        const evento = { id: eventos.length + 1, description: '', ...dados };
        eventos.push(evento);
        return { status: 201, resposta: evento };
      },
    };
  }

  exportar.eventos = { CATEGORIAS, EXEMPLOS, validar, criarAgenda, somarDias };
})(typeof module !== 'undefined' ? module.exports : (window.Regras = window.Regras || {}));
