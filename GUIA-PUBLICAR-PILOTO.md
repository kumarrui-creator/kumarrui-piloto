# Publicar o piloto Kumarrui

Este guia configura o piloto para acesso público por link. Qualquer pessoa com o endereço poderá abrir o site e usar a ligação à IA.

## 1. Repositório e código

O repositório GitHub usado pelo serviço é público, por isso o código pode ser visto por qualquer pessoa. O `.gitignore` exclui `.env`; confirma sempre que a chave da API não aparece nos ficheiros enviados ao GitHub. Mantém `OPENAI_API_KEY` apenas como variável secreta no Render.

## 2. Serviço no Render

O serviço Web Service já está ligado ao repositório `kumarrui-piloto`. Mantém as definições existentes de publicação. O plano Free pode adormecer após um período sem visitas, e o primeiro acesso depois disso pode demorar.

## 3. Variáveis no Render

Na área **Environment** do serviço, mantém: `HOST` = `0.0.0.0` e `OPENAI_API_KEY` configurada como segredo. `OPENAI_MODEL` pode manter o modelo atual.

Para deixar o piloto público sem pedir código, remove `PILOT_ACCESS_CODE` da área **Environment** e publica novamente o serviço. Se definires essa variável com pelo menos 16 caracteres, o acesso volta a pedir o utilizador `kumarrui` e o código.

Quando a publicação terminar, partilha o endereço `https://kumarrui-piloto.onrender.com`. Qualquer pessoa com o link poderá enviar pedidos à API configurada no serviço.

## 4. Utilização e privacidade

- Mantém o limite de gasto da API em 5 € e acompanha o consumo. Um limite pode ser aplicado com algum atraso, incluindo pedidos que já estejam em curso.
- O servidor limita pedidos a 10 por minuto por endereço de origem; esta proteção não substitui o limite de gasto.
- Informa quem testar que as mensagens enviadas à IA são processadas pela OpenAI. O servidor não guarda conversas; o histórico só fica no navegador se a pessoa ativar essa opção.
- Se terminares o piloto, suspende o serviço no Render e revê a chave da API.
