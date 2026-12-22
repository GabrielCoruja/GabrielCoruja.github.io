/*
  Regras da Locadora de Carros reproduzidas no navegador.
  Origem: github.com/GabrielCoruja/drive-rental-control (RentalCarUseCase, RentalCarPersistence e seeders).
  Conferidas contra a API de verdade: mesmas chamadas, mesmos códigos e mensagens.
*/
(function (exportar) {
  'use strict';

  const CARROS = [
    ['ABC-1234', 'Corsa', 'Chevrolet', 'red'], ['DEF-5678', 'Opala', 'Chevrolet', 'gray'],
    ['GHI-9012', 'Chevette', 'Chevrolet', 'blue'], ['JKL-3456', 'Monza', 'Chevrolet', 'red'],
    ['MNO-7890', 'Fusca', 'Volkswagen', 'gray'], ['PQR-1234', 'Brasilia', 'Volkswagen', 'blue'],
    ['STU-5678', 'Kombi', 'Volkswagen', 'red'], ['VWX-9012', 'Corcel', 'Ford', 'gray'],
    ['YZA-3456', 'Maverick', 'Ford', 'blue'], ['BCD-7890', 'Fiesta', 'Ford', 'green'],
  ].map(([licensePlateId, name, brand, color]) => ({ licensePlateId, name, brand, color }));

  const MOTORISTAS = [
    [1, 'Lucas Silva', 'lucas.silva@email.com'], [2, 'João Nascimento', 'joao.nascimento@email.com'],
    [3, 'Maria Silva', 'maria.silva@email.com'], [4, 'Pedro Silva', 'pedro.silva@email.com'],
    [5, 'Pedro Nascimento', 'pedro.nascimento@email.com'],
  ].map(([id, fullname, email]) => ({ id, fullname, email }));

  function criarLocadora() {
    // Dos quatro registros de exemplo, dois ainda estão em aberto: Lucas com o Monza e João com o Opala.
    let usos = [
      { driverId: 2, licensePlateId: 'DEF-5678', endDate: null },
      { driverId: 1, licensePlateId: 'JKL-3456', endDate: null },
    ];
    const abertos = () => usos.filter((u) => u.endDate === null);
    const doMotorista = (id) => abertos().find((u) => u.driverId === id) || null;
    const doCarro = (placa) => abertos().find((u) => u.licensePlateId === placa) || null;

    // POST /rentals: um carro por motorista e um motorista por carro.
    function alugar(driverId, licensePlateId, agora = new Date()) {
      if (doMotorista(driverId) || doCarro(licensePlateId)) {
        return { status: 400, resposta: { message: 'Car or Driver already in use' } };
      }
      const uso = { driverId, licensePlateId, startDate: agora, endDate: null, description: 'job' };
      usos.push(uso);
      return { status: 201, resposta: { startDate: agora.toISOString(), licensePlateId, driverId, description: 'job' } };
    }

    // PUT /rentals/:driverId: encerra o uso em aberto do motorista.
    function devolver(driverId, agora = new Date()) {
      const uso = doMotorista(driverId);
      if (!uso) return { status: 404, resposta: { message: 'Driver not found' } };
      uso.endDate = agora;
      return { status: 200, resposta: { licensePlateId: uso.licensePlateId, driverId, endDate: agora.toISOString(), description: uso.description || 'job' } };
    }

    return { alugar, devolver, doMotorista, doCarro };
  }

  exportar.locadora = { CARROS, MOTORISTAS, criarLocadora };
})(typeof module !== 'undefined' ? module.exports : (window.Regras = window.Regras || {}));
