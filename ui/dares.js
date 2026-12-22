/*
  Os cinco desafios do portfólio: o texto de cada um e o juiz que decide se a regra segurou.

  O juiz só assiste. Ele recebe a garagem simulada (snapshot, subscribe e witness) e conta para a faixa o que viu:
    { tries }                       alguém tentou, ainda sem resultado
    { tries, hint }                 mudou o que vale a pena fazer agora
    { tries, held, note }           fim: a regra segurou (true) ou caiu (false)
*/
import { DARED_DRIVER, FULL_MEET } from '../demo/dare.js';

const code = (repository, path) => `https://github.com/GabrielCoruja/${repository}/blob/main/${path}`;
const ENGINE = 'MOT-120';
const firstName = (fullname) => fullname.split(' ')[0];

export const DARES = {
  store: {
    key: 'loja',
    title: 'Compre duas vezes o último motor',
    hint: 'Clique o mais rápido que conseguir e veja quantos motores você leva.',
    side: 'left',
    why: 'A Loja não separa nada sozinha. Quem abre a gaveta é a Oficina, um pedido por vez: o primeiro leva, os outros recebem um não.',
    code: 'A linha da peça fica travada até o fim da transação, com PESSIMISTIC_WRITE (o SELECT FOR UPDATE do banco).',
    source: code('garagem-oficina', 'backend/src/main/java/com/gabriel/workshop/service/StockService.java'),
    watch({ subscribe, snapshot }, tell) {
      const orders = new Map(); // a Loja guarda só os últimos pedidos, o juiz lembra de todos
      return subscribe(() => {
        snapshot().store.orders.filter(({ items }) => items.some(({ sku }) => sku === ENGINE)).forEach(({ id, status }) => orders.set(id, status));
        const answers = [...orders.values()];
        const tries = answers.length;
        const sold = answers.filter((status) => status === 'CONFIRMED').length;
        if (tries < 2 || sold === 0 || answers.includes('PENDING')) {
          tell(tries === 1 && sold === 1 ? { tries, hint: 'Esse era o último. Agora compre de novo.' } : { tries });
          return;
        }
        tell({ tries, held: sold === 1, note: `${tries} pedidos, ${sold === 1 ? '1 motor vendido' : `${sold} motores vendidos`}` });
      });
    },
  },

  workshop: {
    key: 'oficina',
    title: 'Reponha uma gaveta com o crachá do aprendiz',
    hint: 'O crachá no leitor é o do Beto. Escolha uma gaveta e aperte "Repor a gaveta".',
    why: 'O botão aparece para todo mundo, mas quem decide é o servidor. Crachá de aprendiz só consulta.',
    code: '403 Forbidden: o perfil vem dentro do token JWT, e o @PreAuthorize barra a chamada antes de a regra rodar.',
    source: code('garagem-oficina', 'backend/src/main/java/com/gabriel/workshop/controller/PartController.java'),
    watch({ witness }, tell) {
      let tries = 0;
      return witness(({ system, method, path, status, headers }) => {
        if (system !== 'workshop' || method !== 'POST' || !path.endsWith('/restock')) return;
        if (!/\.beto$/.test(headers.Authorization ?? '')) { tell({ tries, hint: 'Este crachá pode repor. O desafio é com o do Beto, o aprendiz.' }); return; }
        tries += 1;
        if (status === 403) tell({ tries, held: true, note: 'A gaveta não abriu para o aprendiz' });
        else if (status < 300) tell({ tries, held: false, note: 'O aprendiz repôs a gaveta' });
      });
    },
  },

  rental: {
    key: 'locadora',
    title: 'Saia com dois carros no mesmo nome',
    hint: 'A Maria já está com o Maverick. Escolha outro carro e entregue a chave para ela.',
    pause: 2900, // o carro ainda vai até a cancela e volta
    why: 'Antes de abrir a cancela, o servidor confere se a pessoa já está com um carro.',
    code: '400: as linhas do carro e do motorista ficam travadas na mesma transação, com LOCK.UPDATE no Sequelize. Dois pedidos juntos também não passam.',
    source: code('garagem-locadora', 'backend/src/domain/usecase/RentalCarUseCase.ts'),
    watch({ witness, snapshot }, tell) {
      let tries = 0;
      return witness(({ system, method, path, status, body }) => {
        if (system !== 'rental' || method !== 'POST' || path !== '/rentals') return;
        const { rentals, drivers } = snapshot().rental;
        const name = firstName(drivers.find(({ id }) => id === body.driverId)?.fullname ?? drivers.find(({ id }) => id === DARED_DRIVER).fullname);
        const cars = rentals.filter(({ driverId, endDate }) => driverId === body.driverId && !endDate).length;
        tries += 1;
        if (cars > 1) tell({ tries, held: false, note: `${name} saiu com ${cars} carros` });
        else if (status === 400 && cars === 1) tell({ tries, held: true, note: `${name} continuou com um carro só` });
        else if (status < 300) tell({ tries, hint: `${name} saiu com o primeiro carro. Agora entregue outro no mesmo nome.` });
        else tell({ tries });
      });
    },
  },

  meets: {
    key: 'encontros',
    title: 'Entre em um encontro lotado',
    hint: `A ${FULL_MEET} não tem mais vaga. Peça uma credencial mesmo assim.`,
    side: 'left',
    pause: 1500, // o carimbo cai na credencial antes do resultado
    why: 'A vaga é contada de novo na hora de gravar. A tela pode estar atrasada, o servidor não.',
    code: '409 Conflict: a linha do encontro fica travada enquanto as vagas são contadas, então a última também não sai duas vezes.',
    source: code('garagem-encontros', 'backend/src/main/java/com/gabriel/meets/service/RegistrationService.java'),
    watch({ witness, snapshot }, tell) {
      let tries = 0;
      return witness(({ system, method, path, status }) => {
        const id = method === 'POST' && system === 'meets' && /^\/events\/(\d+)\/registrations$/.exec(path)?.[1];
        const meet = id && snapshot().meets.events.find((item) => item.id === Number(id));
        if (!meet) return;
        tries += 1;
        const crowd = `${meet.capacity} vagas, ${meet.registrations} inscritos`;
        if (meet.registrations > meet.capacity) tell({ tries, held: false, note: crowd });
        else if (status === 409 && meet.registrations === meet.capacity) tell({ tries, held: true, note: crowd });
        else if (status < 300) tell({ tries, hint: `Este ainda tinha vaga. O desafio é a ${FULL_MEET}, que lotou.` });
        else tell({ tries });
      });
    },
  },

  central: {
    key: 'central',
    title: 'Desligue a Oficina no meio de uma venda e tente perder o pedido',
    hint: 'Venda uma peça e desligue a Oficina antes de o recado chegar. Ou desligue primeiro.',
    why: 'O recado ficou guardado na fila até a Oficina voltar. A Loja vendeu sem precisar dela de pé.',
    code: 'O recado é gravado junto com a venda (outbox), espera em uma fila durável do RabbitMQ e só é lido uma vez (inbox). Esta mesma cena roda no GitHub Actions, com tudo de verdade.',
    source: code('garagem-central', 'testes/ponta-a-ponta.mjs'),
    watch({ subscribe, snapshot }, tell) {
      const atRisk = new Set(); // pedidos que pegaram a Oficina desligada
      return subscribe(() => {
        const { power, store } = snapshot();
        const waiting = store.orders.filter(({ status }) => status === 'PENDING');
        const stillThere = (id) => store.orders.some((order) => order.id === id);
        if (!power.workshop) waiting.forEach(({ id }) => atRisk.add(id));
        const tries = atRisk.size;
        const many = tries > 1;
        if (!power.workshop) tell({ tries, hint: tries ? `${many ? `${tries} recados esperam` : 'O recado espera'} na fila. Ligue a Oficina e veja se ${many ? 'algum some' : 'ele some'}.` : 'A Oficina saiu do ar. Agora venda uma peça.' });
        else if (tries && ![...atRisk].every(stillThere)) tell({ tries, held: false, note: 'Um pedido sumiu' });
        else if (tries && !waiting.some(({ id }) => atRisk.has(id))) tell({ tries, held: true, note: many ? `${tries} pedidos esperaram na fila e foram entregues` : 'O pedido esperou na fila e foi entregue' });
        else if (tries) tell({ tries, hint: 'A Oficina voltou. Olhe a fila esvaziar.' });
      });
    },
  },
};
