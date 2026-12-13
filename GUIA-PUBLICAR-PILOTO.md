# Publicar o piloto Kumarrui

Este guia prepara um piloto fechado, acessível por convite. A publicação torna o site acessível pela internet; não publiques até reveres os limites e a privacidade.

## 1. Preparar um repositório privado

Cria um repositório **privado** no GitHub e envia apenas os ficheiros do projeto. O `.gitignore` exclui `.env` e outros ficheiros de ambiente; confirma que `.env` não aparece na lista antes de publicar. Nunca envies a chave da API para o GitHub.

## 2. Criar o serviço web

No Render, cria um **Web Service** ligado ao repositório privado. Usa:

- Build command: `npm install`
- Start command: `node server.mjs`
- Plano: Free para o piloto inicial

O plano Free pode adormecer após 15 minutos sem visitas, e o primeiro acesso depois disso pode demorar.

## 3. Configurar as variáveis secretas no Render

Na área **Environment** do serviço, define:

- `HOST` = `0.0.0.0`
- `PILOT_ACCESS_CODE` = um código aleatório com pelo menos 16 caracteres, partilhado apenas com os convidados
- `OPENAI_API_KEY` = a chave configurada por ti na conta da API
- `OPENAI_MODEL` = o modelo que já usas, se necessário

Não coloques a chave da API neste ficheiro, no repositório, em mensagens ou no navegador. O serviço falha ao iniciar publicamente se faltar um código de acesso válido.

Quando o Render concluir a publicação, envia aos convidados o endereço `onrender.com` e o código de acesso. O navegador pedirá o nome de utilizador `kumarrui` e o código. Partilha o código por um canal apropriado e não recolhas as conversas dos participantes.

## 4. Antes de convidar pessoas

- Configura um limite de gasto efetivo para o projeto da API, além dos alertas. Os alertas, por si só, não interrompem pedidos e os limites podem exceder ligeiramente antes de serem aplicados.
- Faz primeiro um acesso de verificação com o código de piloto e confirma que a página abre e que a ligação à IA responde.
- Convida um grupo pequeno de adultos, informa que as mensagens enviadas à IA são processadas pelo fornecedor e pede feedback sem cópias de conversas nem dados identificáveis.
- Se o piloto terminar, suspende o serviço no Render e revoga ou roda a chave/código que já não forem necessários.

O servidor limita pedidos por endereço de origem, mas esta proteção básica não substitui os limites da conta da API. A chave da API e o código de acesso nunca devem ser partilhados neste chat.
