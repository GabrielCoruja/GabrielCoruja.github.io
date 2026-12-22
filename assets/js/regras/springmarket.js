/*
  Regras do SpringMarket reproduzidas no navegador.
  Origem: github.com/GabrielCoruja/java-spring-ecommerce-api
  (SecurityConfiguration, @PreAuthorize dos controllers, services, ManagerException e DatabaseSeeder).
*/
(function (exportar) {
  'use strict';

  const PERFIS = ['anonimo', 'USER', 'MANAGER', 'ADMIN'];
  const GERENCIA = ['MANAGER', 'ADMIN'];

  const ROTAS = [
    { id: 'criar-usuario', grupo: 'Usuários', metodo: 'POST', rota: '/users', acesso: null, resumo: 'cadastrar um usuário' },
    { id: 'login', grupo: 'Usuários', metodo: 'POST', rota: '/auth/login', acesso: null, resumo: 'entrar no sistema' },
    { id: 'listar-usuarios', grupo: 'Usuários', metodo: 'GET', rota: '/users', acesso: ['ADMIN'], resumo: 'ver a lista de usuários' },
    { id: 'ver-usuario', grupo: 'Usuários', metodo: 'GET', rota: '/users/1', acesso: ['ADMIN'], resumo: 'ver os dados de um usuário' },
    { id: 'listar-produtos', grupo: 'Produtos', metodo: 'GET', rota: '/products', acesso: GERENCIA, resumo: 'ver os produtos' },
    { id: 'ver-produto', grupo: 'Produtos', metodo: 'GET', rota: '/products/1', acesso: GERENCIA, resumo: 'ver um produto' },
    { id: 'criar-produto', grupo: 'Produtos', metodo: 'POST', rota: '/products', acesso: GERENCIA, resumo: 'cadastrar um produto' },
    { id: 'alterar-produto', grupo: 'Produtos', metodo: 'PUT', rota: '/products/2', acesso: GERENCIA, resumo: 'mudar o preço de um produto' },
    { id: 'excluir-produto', grupo: 'Produtos', metodo: 'DELETE', rota: '/products/3', acesso: GERENCIA, resumo: 'excluir o produto 3' },
    { id: 'listar-vendas', grupo: 'Vendas', metodo: 'GET', rota: '/sales', acesso: GERENCIA, resumo: 'ver as vendas' },
    { id: 'ver-venda', grupo: 'Vendas', metodo: 'GET', rota: '/sales/1', acesso: GERENCIA, resumo: 'ver uma venda' },
    { id: 'criar-venda', grupo: 'Vendas', metodo: 'POST', rota: '/sales', acesso: GERENCIA, resumo: 'registrar uma venda' },
  ];

  const NEGADO = { error: 'Credenciais inválidas!' };

  function criarApi() {
    let estado;
    const zerar = () => {
      estado = {
        usuarios: [{ id: 1, username: 'coruja', role: 'ADMIN' }],
        produtos: [{ id: 1, name: 'Arroz', price: 10 }, { id: 2, name: 'Feijao', price: 20 }],
        vendas: [
          { saleId: 1, products: [{ productId: 1, quantity: 20 }, { productId: 2, quantity: 10 }] },
          { saleId: 2, products: [] },
          { saleId: 3, products: [] },
        ],
        proximoProduto: 3,
      };
    };
    zerar();

    const corpoDe = (id, perfil) => {
      switch (id) {
        case 'criar-usuario':
          return perfil === 'ADMIN'
            ? { username: 'bia', email: 'bia@email.com', password: '******', role: 'MANAGER' }
            : { username: 'ana', email: 'ana@email.com', password: '******', role: 'ADMIN' };
        case 'login': return { username: 'coruja', password: '******' };
        case 'criar-produto': return { name: 'Café', price: 18.5 };
        case 'alterar-produto': return { name: 'Feijão', price: 22 };
        case 'criar-venda': return [{ productId: 1, quantity: 2 }];
        default: return null;
      }
    };

    /*
      Onde a requisição sem login para:
      - o filtro libera POST /users, POST /auth/login e qualquer GET de um nível só (GET /products);
      - nos GET de um nível, quem barra é o @PreAuthorize, com a mensagem da própria API;
      - nas demais rotas, o Spring Security barra antes de chegar ao controller.
    */
    const passaNoFiltro = (rota, perfil) => perfil !== 'anonimo'
      || rota.acesso === null
      || (rota.metodo === 'GET' && /^\/[^/]+$/.test(rota.rota));

    function executar(rota, perfil, gravar) {
      const corpo = corpoDe(rota.id, perfil);
      const achar = (id) => estado.produtos.find((p) => p.id === id);
      switch (rota.id) {
        case 'criar-usuario': {
          if (estado.usuarios.some((u) => u.username === corpo.username)) {
            return { status: 409, resposta: { error: 'Nome de usuário ou e-mail já cadastrado!' } };
          }
          // O perfil enviado só vale quando quem pede já é ADMIN. No cadastro público é sempre USER.
          const novo = { id: estado.usuarios.length + 1, username: corpo.username, role: perfil === 'ADMIN' ? corpo.role : 'USER' };
          if (gravar) estado.usuarios.push(novo);
          return { status: 201, resposta: novo };
        }
        case 'login': return { status: 200, resposta: { token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3Mi…' } };
        case 'listar-usuarios': return { status: 200, resposta: estado.usuarios.map((u) => ({ ...u })) };
        case 'ver-usuario': return { status: 200, resposta: { ...estado.usuarios[0], sales: [] } };
        case 'listar-produtos': return { status: 200, resposta: estado.produtos.map((p) => ({ ...p })) };
        case 'ver-produto': return { status: 200, resposta: { ...achar(1) } };
        case 'criar-produto': {
          const novo = { id: estado.proximoProduto, ...corpo };
          if (gravar) { estado.produtos.push(novo); estado.proximoProduto += 1; }
          return { status: 201, resposta: { ...novo } };
        }
        case 'alterar-produto': {
          const novo = { id: 2, ...corpo };
          if (gravar) Object.assign(achar(2), corpo);
          return { status: 200, resposta: novo };
        }
        case 'excluir-produto': {
          if (!achar(3)) return { status: 404, resposta: { error: 'Product Not Found!' } };
          if (gravar) estado.produtos = estado.produtos.filter((p) => p.id !== 3);
          return { status: 204, resposta: null };
        }
        case 'listar-vendas': return { status: 200, resposta: estado.vendas.map((v) => ({ ...v })) };
        case 'ver-venda': return { status: 200, resposta: { ...estado.vendas[0] } };
        case 'criar-venda': {
          const nova = { saleId: estado.vendas.length + 1, products: corpo };
          if (gravar) estado.vendas.push(nova);
          return { status: 200, resposta: nova };
        }
        default: throw new Error(`rota desconhecida: ${rota.id}`);
      }
    }

    // etapa: última parada da requisição (1 filtro, 2 permissão, 3 controller, 4 service, 5 banco)
    function chamar(id, perfil, { gravar = true } = {}) {
      const rota = ROTAS.find((r) => r.id === id);
      const pedido = { metodo: rota.metodo, rota: rota.rota, perfil, corpo: corpoDe(id, perfil) };
      if (!passaNoFiltro(rota, perfil)) return { ...pedido, status: 403, resposta: null, etapa: 1 };
      if (rota.acesso && !rota.acesso.includes(perfil)) return { ...pedido, status: 403, resposta: NEGADO, etapa: 2 };
      return { ...pedido, ...executar(rota, perfil, gravar), etapa: 5 };
    }

    return { chamar, prever: (id, perfil) => chamar(id, perfil, { gravar: false }).status, zerar };
  }

  exportar.springmarket = { PERFIS, ROTAS, criarApi };
})(typeof module !== 'undefined' ? module.exports : (window.Regras = window.Regras || {}));
