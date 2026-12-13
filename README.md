# ESPIRITUALOGIA Kumarrui — protótipo local

O protótipo pode ser aberto em `index.html` sem servidor; nesse modo, a conversa com IA não funciona. A área de IA usa um servidor local; a chave da API fica no servidor, nunca no HTML.

## Preparar a ligação à IA

1. Faz uma cópia de `.env.example` com o nome `.env`.
2. Coloca a chave da API em `OPENAI_API_KEY` dentro de `.env`.
3. No terminal do VS Code, dentro desta pasta, executa `npm start`.
4. Abre `http://127.0.0.1:3000` no navegador.

Não partilhes a chave nem a coloques em `index.html`. A rota `/api/chat` envia apenas o histórico que o navegador lhe fornece à API; o servidor não guarda conversas. A conversa só fica guardada entre visitas se a pessoa ativar essa opção: nesse caso, o histórico fica no armazenamento local do navegador deste dispositivo, não sincroniza com outros dispositivos e pode ser visto por quem usar o mesmo perfil. “Limpar conversa” apaga esse histórico local. A opção `store: false` desativa a gravação da resposta na API, mas não substitui a leitura da política atual de tratamento de dados do fornecedor.

Esta preparação não torna o site público. O servidor limita pedidos a 10 por minuto por endereço de origem como proteção básica do protótipo. Antes de publicar, será preciso configurar limites adequados no alojamento e na API, rever a privacidade e proteger a chave e a utilização da API.
