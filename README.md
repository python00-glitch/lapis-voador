<p align="center"><a href="https://lapis-voador.vercel.app"><img src="docs/imagens/capa.png" alt="Lápis Voador: título em papel recortado, um lápis desenhando um laço no céu e cinco bichos brasileiros espiando entre as folhas" width="100%"></a></p>

<h1 align="center">✏️ Lápis Voador</h1>

<p align="center"><b>A videochamada em que as crianças desenham juntas, por cima dos rostos, e aprendem a passar a vez.</b></p>

<p align="center">
  <a href="https://github.com/python00-glitch/lapis-voador/actions/workflows/testes.yml"><img alt="Testes" src="https://img.shields.io/github/actions/workflow/status/python00-glitch/lapis-voador/testes.yml?branch=main&style=for-the-badge&label=Testes"></a>
  <img alt="Node 22 ou mais novo" src="https://img.shields.io/badge/Node-22%2B-1c7a55?style=for-the-badge">
  <img alt="Android 8 ou mais novo" src="https://img.shields.io/badge/Android-8%2B-8a5cf0?style=for-the-badge">
  <img alt="Vídeo direto com WebRTC" src="https://img.shields.io/badge/V%C3%ADdeo-WebRTC-f2647a?style=for-the-badge">
  <img alt="Uma dependência" src="https://img.shields.io/badge/Depend%C3%AAncias-1-ffc52e?style=for-the-badge">
</p>

<p align="center"><img src="docs/imagens/chamada.gif" alt="Quatro crianças numa chamada: o lápis voa de uma para outra enquanto elas colocam coroa, óculos e bigode nos bichos" width="800"></p>

<h3 align="center"><a href="https://lapis-voador.vercel.app">🖍️ Pegue o lápis e brinque agora</a></h3>
<p align="center">Na página, você reveza o lápis com três bichos do computador.<br>Para chamar alguém de verdade, <a href="https://lapis-voador.onrender.com"><b>crie uma sala</b></a> e mande o link. Ao abrir, pode demorar cerca de um minuto.</p>

<p align="center"><a href="#por-que-existe">Por que existe</a> · <a href="#a-turma">A turma</a> · <a href="#telas">Telas</a> · <a href="#como-funciona">Como funciona</a> · <a href="#rodar">Rodar</a> · <a href="#publicar">Publicar</a> · <a href="#app-android">Android</a></p>

<p align="center"><img src="docs/imagens/risco.svg" alt="" width="100%"></p>

## Por que existe

Criança em videochamada enjoa rápido, e com um lápis só sempre tem briga. Aqui o lápis tem tempo: ele fica um pouco com cada uma e **voa sozinho para a próxima**. Ninguém precisa tomar da mão de ninguém.

| | |
|---|---|
| 🎨 **Desenho por cima dos rostos** | Giz de cera, canetinha, arco-íris, borracha e 8 adesivos. O chapéu cai na mesma cabeça em todas as telas. |
| ⏳ **A vez de cada um** | Um anel mostra o tempo. No fim aparece "Termina seu desenho!" e o lápis voa. |
| 🦜 **Bichos brasileiros** | Capivara, onça, sapo, arara, tatu e preguiça. Sem câmera, a criança aparece como seu bicho. |
| 🔒 **Espaço do adulto** | Segure o cadeado por 2 segundos para mudar o tempo, silenciar, remover, trancar ou encerrar. |
| 🔗 **Entrada por link** | Até 4 pessoas, sem cadastro. |
| 🙈 **Nada é gravado** | A sala vive só na memória e some no fim. |

## A turma

<p align="center"><img src="docs/imagens/bichos.svg" alt="Capivara, onça, sapo, arara, tatu e preguiça" width="100%"></p>

E os adesivos que eles vestem:

<p align="center"><img src="docs/imagens/adesivos.svg" alt="Estrela, coração, coroa, bigode, óculos, folha, chapéu de festa e raio" width="100%"></p>

## Telas

| No celular | Espaço do adulto | O desenho final |
|:---:|:---:|:---:|
| <img src="docs/imagens/celular.png" alt="Chamada no celular" height="330"> | <img src="docs/imagens/adulto.png" alt="Painel com tempo, modo e pessoas" height="250"> | <img src="docs/imagens/final.png" alt="Os bichos vestindo o desenho" height="250"> |

## Como funciona

```mermaid
flowchart LR
  A["📱 Criança A"] <-- "vídeo e voz, direto" --> B["💻 Criança B"]
  A <-- "traços e vez" --> S(["✏️ Servidor: juiz da vez"])
  B <-- "traços e vez" --> S
```

O servidor decide de quem é o lápis e recusa traço de quem está sem ele. Vídeo e voz não passam por ele.

```
lib/room.js     regras da sala, da vez e do desenho
server.js       páginas, conexão em tempo real e limites
public/         telas, folha de desenho, vídeo e bichos
site/           página pública de apresentação
android/        app Android e gerador do APK
test/           regras e chamada com três navegadores
docs/projeto.md decisões do projeto
```

## Rodar
```
npm install
npm start        # http://localhost:3000
```
A câmera só funciona em `localhost` ou em endereço `https`. Para testar entre aparelhos, publique o app.

## Publicar
Precisa de um servidor Node sempre ligado, em **uma única instância**, porque as salas vivem na memória. Funciona em Render (`render.yaml`), Railway, Fly.io ou qualquer lugar com Docker. Não use hospedagem que divide o app em várias instâncias.

| Variável | Para quê |
|---|---|
| `PORT` | Porta (padrão 3000) |
| `ICE_SERVERS` | JSON com servidores STUN/TURN. Sem TURN, parte das redes móveis não conecta o vídeo; o desenho continua funcionando. |
| `MAX_ROOMS` | Limite de salas abertas (padrão 200) |

Exemplo: `ICE_SERVERS='[{"urls":"stun:stun.l.google.com:19302"},{"urls":"turn:SEU_TURN:3478","username":"u","credential":"s"}]'`

## Testar
```
npm test         # regras da sala e da vez
npm run e2e      # três navegadores numa chamada (precisa do Playwright)
```

## Privacidade
Vídeo e voz vão direto entre os aparelhos, criptografados. O servidor só guarda na memória apelido, bicho, cor e o desenho, e apaga tudo quando a sala acaba. Quem está na mesma sala pode descobrir o endereço IP dos outros, como em toda chamada direta: compartilhe o link só com conhecidos. Para abrir ao público, veja "opção B" em `docs/projeto.md`.

## App Android
`android/build.sh` gera o APK assinado, e `android/testar.sh` testa a janela Android.
```
cd android
SERVIDOR=https://lapis-voador.onrender.com VERSAO=3 ./build.sh
```
Com `SERVIDOR`, o app abre direto. Sem ele, pede o link na primeira vez. Aumente `VERSAO` a cada atualização: o nome do app mostra a versão (`VERSAO=3` vira "Lápis Voador 1.2").
A pasta `android/chave/` assina o app e fica fora do git: guarde uma cópia, pois sem ela não dá para atualizar o app instalado.

## Créditos

Bichos, adesivos e ícones foram desenhados para este projeto. Letras: [Chango](public/fonts/LICENSE-chango.txt) e [Grandstander](public/fonts/LICENSE-grandstander.txt), cada uma com sua licença aberta.

<p align="center"><img src="docs/imagens/risco.svg" alt="" width="100%"></p>
<p align="center"><b>De quem é a vez agora?</b></p>
