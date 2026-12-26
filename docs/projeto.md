# Lápis Voador: projeto e plano

Aprovado em 26/12/2026 (opção A: família e conhecidos, entrada por link).

## Para quê
Videochamada em que até 4 crianças desenham juntas por cima dos rostos e aprendem,
brincando, a passar a vez. Inspirada na dinâmica de um episódio infantil; nome,
personagens, textos e visual são originais.

## Decisões
- **Entrada:** sala por link secreto, sem cadastro. Apelido, cor e um bicho brasileiro.
- **Vez:** o servidor é o juiz. O lápis passa sozinho no fim do tempo, e quem está sem
  o lápis não consegue desenhar. Modo livre opcional.
- **Rostos alinhados:** o palco é sempre quadrado e espelhado igual para todos. Assim o
  chapéu cai na mesma cabeça em qualquer tela.
- **Adulto:** segurar o cadeado por 2 segundos abre tempo, passar a vez, silenciar,
  remover, trancar sala, pausar, limpar e encerrar.
- **Privacidade:** nada é gravado nem salvo em banco; a sala vive na memória e some.
  A imagem final leva os bichos no lugar dos rostos.
- **Fora do escopo (opção B):** contas, contatos, pagamentos, consentimento formal.

## Abordagens consideradas
1. **Servidor Node pequeno + vídeo direto entre aparelhos (escolhida).** Uma dependência,
   sem serviço pago. Bom até 4 pessoas. Algumas redes móveis exigem um servidor TURN.
2. Serviço de vídeo pronto (LiveKit, Daily): conexão mais robusta, mas com conta e custo.
3. Supabase Realtime sem servidor: menos infraestrutura, mas sem um juiz confiável da vez.

## Partes
1. `lib/room.js`: regras da sala, da vez e do desenho, com testes.
2. `server.js`: arquivos, WebSocket, limites e segurança.
3. `public/`: telas, tela de desenho, vídeo, bichos.
4. `test/e2e.mjs`: três navegadores reais numa mesma chamada.
