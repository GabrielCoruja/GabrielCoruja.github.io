/** Deixa outras partes da página assistirem às respostas da API simulada, sem mudar nada nelas. */
export function createWitness(request) {
  const listeners = new Set();
  return {
    witness(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    async request(system, path, options = {}) {
      const response = await request(system, path, options);
      if (listeners.size) {
        const answer = response.status === 204 ? null : await response.clone().json();
        const { method = 'GET', headers = {}, body } = options;
        const seen = { system, path, method, headers, body: body ? JSON.parse(body) : undefined, status: response.status, answer };
        listeners.forEach((listener) => listener(seen));
      }
      return response;
    },
  };
}
