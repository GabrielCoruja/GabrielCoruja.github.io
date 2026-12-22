# gabrielcoruja.github.io

Meu portfólio, publicado pelo GitHub Pages em **https://gabrielcoruja.github.io/**.

![A abertura do site: a frase "Eu cuido do que acontece depois do clique" e uma coruja-robô de cerâmica branca](assets/img/compartilhar.jpg)

Feito com **HTML, CSS e JavaScript**, sem framework e sem etapa de build. A única biblioteca é o [three.js](https://threejs.org/), que desenha a coruja em 3D.

## O que tem na página

A coruja acompanha a página inteira. São quatro telas, e em cada uma ela está de um jeito:

| Tela | O que acontece |
| :-- | :-- |
| Abertura | Um botão manda um pedido para dentro da coruja, que confere a permissão, aplica a regra, grava e devolve a resposta. Dá para testar sem permissão, com pedido repetido e enchendo a fila |
| Quem sou | Conforme a página rola, ela se abre em peças, e cada peça conta um pedaço da minha história |
| Tente quebrar | Quatro projetos, quatro regras e um último desafio com todos ligados. Cada um abre em outra aba, no ponto certo para tentar furar a regra, e o placar daqui muda quando a pessoa volta |
| Contato | Ela se fecha, e a página termina |

A trajetória completa, os projetos por dentro e os meus primeiros projetos ficam em [`trajetoria/`](trajetoria/index.html). O seletor **Explicar para** troca os textos entre "quem contrata" e "quem programa".

### Como o desafio funciona

O link leva `?desafio` no endereço. O projeto recomeça do zero, só na memória daquela aba, e um juiz assiste às respostas da API: quando a regra segura (ou cai), ele anota o resultado no navegador, na chave `coruja-desafios`. O [`assets/js/desafios.js`](assets/js/desafios.js) lê essa chave e muda o placar. Os textos e o juiz de cada desafio ficam em [`garagem-central/ui/dares.js`](garagem-central/ui/dares.js).

## A coruja em 3D

Nada nela é modelo pronto. Casca, visor, engrenagens e canos são calculados em [`assets/js/coruja3d.js`](assets/js/coruja3d.js), e cada olho tem 460 pontos na espiral do girassol.

| Arquivo | O que faz |
| :-- | :-- |
| [`coruja3d.js`](assets/js/coruja3d.js) | Desenha a coruja, os canos e o piso, e sabe abrir e fechar as peças |
| [`percurso.js`](assets/js/percurso.js) | Calcula, para cada ponto da rolagem, onde ela fica, para que lado se vira e o quanto está aberta |
| [`maquina.js`](assets/js/maquina.js) | Decide o que acontece com cada pedido e move a coruja, quadro a quadro |
| [`pecas.js`](assets/js/pecas.js) | Mostra as legendas da coruja aberta e liga cada uma à sua peça |

O 3D só é baixado depois que a página abriu, e só em aparelhos com placa de vídeo. Nos outros casos (economia de dados, movimento reduzido, máquina sem placa de vídeo) ficam as fotos da coruja, e o resto da página funciona igual. Se o aparelho não der conta, o desenho perde resolução até ficar fluido.

- `?3d=sim` no endereço liga o 3D mesmo sem placa de vídeo, para testar.
- `assets/js/vendor/three.js` tem só as classes usadas. Para gerar de novo, veja [`ferramentas/empacotar-three.mjs`](ferramentas/empacotar-three.mjs).
- As fotos em `assets/img/coruja-*.webp` saem da própria cena, com `criarCena3d(tela, { fundo: false })`.

## Ninho, o sistema de design

As cores, os tipos e as peças ficam em [`ninho/ninho.css`](ninho/ninho.css), com um guia em **https://gabrielcoruja.github.io/ninho/**. Qualquer projeto pode usar:

```html
<link rel="stylesheet" href="https://gabrielcoruja.github.io/ninho/ninho.css">
```

## Estrutura

```
index.html            página principal
404.html              página não encontrada
ninho/                sistema de design e guia
trajetoria/           onde trabalhei, os projetos por dentro e os primeiros projetos
assets/site.css       estilos da página principal (trajetoria.css, os da trajetória)
assets/js/            a coruja, o percurso, o placar e a trajetória
assets/js/vendor/     three.js (licença MIT)
assets/fonts/         Saira, Hubot Sans, Mona Sans, Doto e B612 Mono (licença OFL)
garagem-central/      onde os quatro sistemas se encontram: contratos, painel, demonstração e Docker com tudo
garagem-*/            as telas prontas da Loja, da Oficina, da Locadora e dos Encontros
ferramentas/          scripts que empacotam o three.js e copiam as telas dos sistemas
projetos/             meus primeiros projetos, de 2019 e 2020
shopping_cart/        leva quem tem o link antigo para a Loja nova
```

## Como executar

```sh
python3 -m http.server 8000   # abra http://localhost:8000
```

## Primeiros projetos

Projetos do início da minha jornada, revisitados em 2026. Continuam simples como quando foram feitos: só HTML, CSS e JavaScript.

| Projeto | O que faz | Online |
| :-- | :-- | :-- |
| [Pixel Art](projetos/project-pixel-art) | Desenhar pixel a pixel, com borracha, cor livre e download em PNG | [ver](https://gabrielcoruja.github.io/projetos/project-pixel-art/) |
| [Adivinhe a Cor](projetos/project-color-guess) | Jogo de adivinhar a cor pelo código RGB, com níveis e recorde | [ver](https://gabrielcoruja.github.io/projetos/project-color-guess/) |
| [Lista de Tarefas](projetos/project-todo-list) | Tarefas com filtros, reordenação, atalhos e salvamento | [ver](https://gabrielcoruja.github.io/projetos/project-todo-list/) |
| [Gerador de Memes](projetos/meme-generator-project) | Upload de imagem, texto no estilo meme, molduras e download | [ver](https://gabrielcoruja.github.io/projetos/meme-generator-project/) |
| [Carta Misteriosa](projetos/project-mystery-letter) | Transforma uma frase numa carta de recortes de revista | [ver](https://gabrielcoruja.github.io/projetos/project-mystery-letter/) |
| [Coruja Social](projetos/coruja-social) | Login e cadastro de uma rede social fictícia, com validação | [ver](https://gabrielcoruja.github.io/projetos/coruja-social/) |
| [Galo Forte e Vingador](projetos/projetos-html-css) | Minha primeira página, só HTML e CSS | [ver](https://gabrielcoruja.github.io/projetos/projetos-html-css/html-css/) |

## Projetos atuais

| Projeto | Feito com | Online |
| :-- | :-- | :-- |
| [Central da coruja](garagem-central) | Node.js, RabbitMQ e Docker Compose | [ver](https://gabrielcoruja.github.io/garagem-central/) |
| [Locadora](https://github.com/GabrielCoruja/drive-rental-control) | Node.js, Express, TypeScript, MySQL e React | [ver](https://gabrielcoruja.github.io/garagem-locadora/) |
| [Oficina](https://github.com/GabrielCoruja/java-spring-ecommerce-api) | Java, Spring Boot, Spring Security, PostgreSQL e Angular | [ver](https://gabrielcoruja.github.io/garagem-oficina/) |
| [Loja](https://github.com/GabrielCoruja/shopping_cart) | Java, Spring Boot, PostgreSQL, React e Redux Toolkit | [ver](https://gabrielcoruja.github.io/garagem-loja/) |
| [Encontros](https://github.com/GabrielCoruja/cultural-events) | Java, Spring Boot, MySQL e Angular | [ver](https://gabrielcoruja.github.io/garagem-encontros/) |

O código de cada sistema fica no repositório dele. As pastas `garagem-loja`, `garagem-oficina`, `garagem-locadora` e `garagem-encontros` daqui guardam só a tela pronta, que o GitHub Pages publica. Mudou uma tela? Com os quatro repositórios clonados ao lado deste, rode [`ferramentas/copiar-telas.sh`](ferramentas/copiar-telas.sh) e envie o resultado.

---

Feito por [Gabriel Dalseco](https://www.linkedin.com/in/gabrieldalseco/).
