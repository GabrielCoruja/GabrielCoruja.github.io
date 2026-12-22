# gabrielcoruja.github.io

Meu portfólio, publicado pelo GitHub Pages em **https://gabrielcoruja.github.io/**.

![A abertura do site: a frase "Eu cuido do que acontece depois do clique" e uma coruja-robô de cerâmica branca](assets/img/compartilhar.jpg)

Feito com **HTML, CSS e JavaScript**, sem framework e sem etapa de build. A única biblioteca é o [three.js](https://threejs.org/), que desenha a coruja em 3D.

## O que dá para fazer na página

| Parte | O que acontece |
| :-- | :-- |
| Abertura | Um botão manda um pedido para dentro da coruja, que confere a permissão, aplica a regra, grava e devolve a resposta. Dá para testar sem permissão, com pedido repetido e enchendo a fila. Um clique na coruja faz a cabeça dar a volta |
| Garagem Coruja | Cinco janelas com os sistemas de verdade. Cada uma começa como uma foto e liga no lugar, e o que acontece em uma aparece nas outras: a peça comprada na Loja sai da gaveta da Oficina |
| Trajetória | Linha do tempo em escala e onde cada tecnologia foi usada |
| Contato | A coruja espia e acompanha o que a pessoa escreve |

O seletor **Explicar para** troca os textos da página inteira entre "quem contrata" e "quem programa".

Os quatro projetos conversam por mensagens no RabbitMQ e ficam em repositórios próprios, reunidos no [garagem-central](https://github.com/GabrielCoruja/garagem-central). Aqui eles rodam em modo demonstração, com os servidores simulados no navegador. Quem liga cada janela é o [`assets/js/janelas.js`](assets/js/janelas.js).

## A coruja em 3D

Nada nela é modelo pronto. Casca, visor, engrenagens e canos são calculados em [`assets/js/coruja3d.js`](assets/js/coruja3d.js), e cada olho tem 460 pontos na espiral do girassol. Quem decide o que acontece com cada pedido é o [`assets/js/maquina.js`](assets/js/maquina.js).

O 3D só é baixado depois que a página abriu, e só em aparelhos com placa de vídeo. Nos outros casos (economia de dados, movimento reduzido, máquina sem placa de vídeo) fica uma foto da coruja, e a tela de resposta funciona igual. Se o aparelho não der conta, o desenho perde resolução até ficar fluido.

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
assets/site.css       estilos só do portfólio
assets/js/            a máquina da abertura, as janelas dos projetos e a trajetória
assets/js/vendor/     three.js (licença MIT)
assets/fonts/         Saira, Hubot Sans, Mona Sans, Doto e B612 Mono (licença OFL)
ferramentas/          script que empacota o three.js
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
| [Central da coruja](https://github.com/GabrielCoruja/garagem-central) | Node.js, RabbitMQ e Docker Compose | [ver](https://gabrielcoruja.github.io/garagem-central/) |
| [Locadora](https://github.com/GabrielCoruja/garagem-locadora) | Node.js, Express, TypeScript, MySQL e React | [ver](https://gabrielcoruja.github.io/garagem-locadora/) |
| [Oficina](https://github.com/GabrielCoruja/garagem-oficina) | Java, Spring Boot, Spring Security, PostgreSQL e Angular | [ver](https://gabrielcoruja.github.io/garagem-oficina/) |
| [Loja](https://github.com/GabrielCoruja/garagem-loja) | Java, Spring Boot, PostgreSQL, React e Redux Toolkit | [ver](https://gabrielcoruja.github.io/garagem-loja/) |
| [Encontros](https://github.com/GabrielCoruja/garagem-encontros) | Java, Spring Boot, MySQL e Angular | [ver](https://gabrielcoruja.github.io/garagem-encontros/) |

---

Feito por [Gabriel Dalseco](https://www.linkedin.com/in/gabrieldalseco/).
