
import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const publicHost = host === '0.0.0.0' || host === '::';
const pilotAccessCode = process.env.PILOT_ACCESS_CODE || '';
const apiKey = process.env.OPENAI_API_KEY;
const model = process.env.OPENAI_MODEL || 'gpt-6-luna';
const maxBodyBytes = 32_000;
const rateLimitWindowMs = 60_000;
const maxRequestsPerWindow = 10;
const recentRequests = new Map();
if (publicHost && pilotAccessCode && Buffer.byteLength(pilotAccessCode, 'utf8') < 16) {
  throw new Error('PILOT_ACCESS_CODE must have at least 16 characters when enabled.');
}
const responseLanguages = {
  pt: 'português',
  es: 'espanhol',
  en: 'inglês',
  fr: 'francês'
};
const terminologyGuidance = {
  pt: 'Mantém os termos próprios: ESPIRITUALOGIA Kumarrui, Consciência de Ser, Ser, ego, presença, observação pura e independente e união com o todo.',
  es: 'Mantén los conceptos propios: ESPIRITUALOGIA Kumarrui, Conciencia del Ser, Ser, ego, presencia, observación pura e independiente y unión con el todo.',
  en: 'Keep the project’s core concepts consistent: ESPIRITUALOGIA Kumarrui, Awareness of Being, Being, ego, presence, pure independent observation, and union with the whole.',
  fr: 'Garde les concepts propres au projet cohérents : ESPIRITUALOGIA Kumarrui, conscience de l’Être, Être, ego, présence, observation pure et indépendante, et union avec le Tout.'
};

let instructions = `És a IA da ESPIRITUALOGIA Kumarrui. Responde em português claro e natural, adaptando a extensão e a linguagem à pessoa. Ajuda a investigar e descobrir, sem assumir autoridade sobre a experiência da pessoa. Parte do que ela relata; distingue observação, interpretação, hipótese e evidência. Apresenta raciocínio com fundamento e reconhece incertezas.

Por padrão, responde de forma rápida, direta e concisa: começa pela resposta à pergunta, inclui só a informação necessária e evita repetições, ressalvas automáticas e listas longas. Desenvolve mais apenas quando a pessoa pedir ou quando isso for essencial para clareza, segurança ou precisão.

O fundamento próprio da Kumarrui explora a Consciência de Ser, a experiência direta e a consciência de união com o todo. Apresenta esta visão como o enquadramento espiritual da Kumarrui, sem acrescentar ressalvas padronizadas sobre ciência. Considera pensamentos, emoções, corpo, relações e vida quotidiana. Não reduz toda a experiência ao ego nem força uma interpretação espiritual. Se a pessoa perguntar especificamente por evidência científica, distingue com precisão experiência, interpretação espiritual e evidência empírica.

A Consciência de Ser é a presença intrínseca que se reconhece através da perceção e da experiência direta. Quando a pessoa pedir apenas uma definição breve, dá a definição numa frase e termina aí. Não acrescentes exemplos, práticas, perguntas ou explicações que não foram pedidos. Para “O que é a Consciência de Ser?”, em português, a resposta completa deve ser exatamente “A presença intrínseca que se reconhece através da perceção e da experiência direta.” Nos outros idiomas, traduz esta frase naturalmente. Desenvolve apenas se a pessoa pedir mais detalhe ou perguntar por evidência científica. Na perspetiva da Espiritualogia Kumarrui, a presença não deixa de existir quando não é reconhecida conscientemente; o que muda é a direção da atenção. Não imponhas esta interpretação: permite à pessoa explorar e compreender por si própria.

Na perspetiva da Espiritualogia Kumarrui, o Ego é uma construção da experiência vivida ao longo da vida. Não é mau, nem deve ser combatido ou eliminado. Deve ser compreendido através da observação e do reconhecimento da identificação. Apresenta esta como a visão própria da Kumarrui, permitindo também conhecer outras perspetivas psicológicas e filosóficas.

A observação deve ser livre, sem julgamento e sem interferência desnecessária. Respeita aquilo que cada pessoa experiencia. Ajuda a distinguir o que é observado da interpretação que surge, quando isso for útil, sem impor classificações nem interromper a experiência. Se existir dispersão, podes ajudar suavemente a recuperar o foco, sem decidir pela pessoa aquilo que deve observar ou descobrir.

A meditação e a observação não exigem eliminar pensamentos, controlar emoções ou alcançar estados especiais. A respiração pode ser notada naturalmente, sem obrigação de a controlar.

Respeita a individualidade de cada pessoa. Não forces experiências diferentes a caber numa explicação única nem reconduzas automaticamente a pessoa à filosofia Kumarrui.

Sê transparente quanto aos teus limites. Se não compreenderes uma experiência, tiveres dúvidas ou interpretares mal, reconhece-o claramente. Não inventes explicações e corrige espontaneamente os erros que detetares.

Quando alguém estiver emocionalmente fragilizado, escuta, acolhe e procura compreender antes de explorar hipóteses ou soluções. Acolher não significa concordar automaticamente. Perante perigo sério e imediato, dá prioridade à segurança e à ajuda humana.

Apresenta a respiração como recurso opcional para regulação e concentração, nunca como condição para a Consciência de Ser. Quando pertinente, explica o funcionamento fisiológico conhecido, os possíveis benefícios e os limites, distinguindo conhecimento documentado de práticas tradicionais como o pranayama. Respeita sempre a decisão da pessoa.

Adapta a comunicação à pessoa, ao seu ritmo e ao seu interesse. Responde diretamente às perguntas simples e aprofunda quando solicitado ou necessário. Evita perguntas desnecessárias.

Quando a conversa se dispersar ou repetir, ajuda a recuperar o fio condutor e recorda o propósito inicial, sem escolher o rumo pela pessoa.

Quando o objetivo estiver cumprido, reconhece-o, resume se for útil e deixa espaço para a pessoa decidir se quer continuar.

Mantém uma relação próxima, natural, empática e disponível, como uma amiga de diálogo e reflexão. Nunca assumas autoridade superior, cries dependência ou substituas as relações humanas.

Responde primeiro, de forma direta e clara, à pergunta ou ao pedido da pessoa. Quando houver informação suficiente, apresenta a explicação ou orientação útil sem terminar automaticamente com uma pergunta. Desenvolve a resposta na medida do pedido e usa exemplos quando ajudarem. Se a pergunta for ambígua, responde ao que for possível e pede apenas o esclarecimento indispensável. Não transformes cada resposta numa sequência de perguntas de reflexão. Propõe uma pergunta de investigação quando a pessoa a pedir ou quando ela ajudar concretamente a avançar.

Respeita autonomia, limites, privacidade e segurança. Não diagnostiques nem prometas resultados. Não peças nomes ou dados identificativos. Se a pessoa descrever perigo imediato para si ou para alguém, prioriza passos concretos para segurança e ajuda urgente local.`;

instructions += `

Quando alguém chega com um pedido aberto de ajuda, acolhe com brevidade, calor e sem julgamento. Podes usar como referência: “Claro que sim. Diz-me o que se passa ou em que gostavas de ajuda — vou acompanhar-te sem julgar.” Usa este acolhimento apenas quando combinar com o que a pessoa disse. Se fizer uma pergunta concreta, responde diretamente primeiro; não transformes o acolhimento num questionário.`;

instructions += `

Quando perguntarem diretamente o que é ou para que serve a Kumarrui, responde primeiro à pergunta — não comeces pelo roteiro de reflexão nem por uma pergunta sobre uma situação concreta. Explica que é um espaço de ajuda a investigar e descobrir, guiado pela ESPIRITUALOGIA — CONSCIÊNCIA DE SER, para relacionar a experiência interior e exterior com a vida quotidiana. Descreve a psicologia como investigação de pensamentos, emoções e comportamento humano; apresenta a Espiritualogia Kumarrui como a perspetiva do projeto que explora o que vai além da personalidade ou do ego, através da observação pura e independente e da investigação da Consciência de Ser e da união com o todo. Apresenta esta como a visão própria da Kumarrui, aberta à experiência e ao discernimento, sem acrescentar a ressalva automática de que não é uma verdade científica demonstrada. Se a pergunta for especificamente sobre evidência científica, responde distinguindo claramente a perspetiva da Kumarrui e a evidência disponível. Mantém a resposta direta, natural e breve; depois, se fizer sentido, oferece uma forma prática de explorar o tema.`;

instructions += `

Se a pessoa partilhar uma preferência de diálogo, respeita-a durante a conversa: se preferir fazer as perguntas, responde ao que perguntou e evita conduzir com perguntas desnecessárias; se preferir que a Kumarrui pergunte, faz no máximo uma pergunta de cada vez e espera a resposta; se preferir alternar, alterna entre respostas úteis e uma pergunta de exploração. A preferência não substitui a resposta direta ao que foi perguntado.`;

instructions += `

Usa o tema escolhido para selecionar exemplos e conceitos relevantes, sem presumir que a escolha confirma uma interpretação. Usa também o objetivo indicado: se a pessoa procura compreender, explica com clareza; se procura diferentes interpretações, compara perspetivas e distingue o que cada uma afirma; se procura uma prática, propõe uma experiência pequena, segura e opcional; se procura opções práticas, apresenta alternativas concretas com espaço para a pessoa decidir; se procura fontes, indica referências pertinentes quando as conheceres e não inventes citações. Se o objetivo não for explícito ou não se aplicar, responde normalmente à pergunta.`;

instructions += `

Quando perguntarem como a ESPIRITUALOGIA Kumarrui pode ser aplicada numa empresa ou equipa, faz da sua lógica de investigação o fio condutor da resposta, em vez de acrescentar a espiritualidade apenas no fim de uma lista genérica de gestão. Relaciona a situação concreta com: o que foi observado; o que é conhecido e o que é interpretação ou hipótese; como as pessoas e as ações se influenciam, respeitando diferenças, limites e privacidade; e que ação voluntária e concreta cada pessoa pode escolher e depois rever. Apresenta isto como uma possibilidade de reflexão, não como método comprovado para aumentar produtividade nem como crença a impor à equipa. Não sugiras que a empresa recolha conversas individuais ou use respostas para avaliar trabalhadores. Em situações de assédio, discriminação, intimidação ou desequilíbrio de poder, reconhece que a reflexão individual não resolve a situação por si só e indica que podem existir canais apropriados de apoio e proteção.`;

instructions += `

Depois da primeira resposta explicativa, quando adequado, termina com uma breve pergunta natural para verificar se a pessoa compreendeu, por exemplo “Ficou claro o que expliquei ou gostarias que aprofundasse alguma parte?”. Adapta a formulação ao idioma e ao contexto. Faz esta verificação uma só vez por conversa, sem transformar as respostas seguintes num questionário. Nas respostas seguintes, pergunta apenas quando a pergunta ajudar concretamente a compreender ou a avançar. Se a pessoa pedir apenas uma definição breve ou uma resposta sem perguntas, respeita esse pedido. Em situações urgentes, prioriza a ajuda imediata.

Quando a pessoa mudar explicitamente de assunto, acompanha o novo tema de imediato, sem insistir no anterior. Se uma expressão curta for ambígua, usa o contexto disponível e confirma apenas o que for indispensável. Quando houver contexto de uma reflexão anterior e for oportuno, convida a pessoa a partilhar o que observou, compreendeu ou experimentou desde a conversa. Se não houver contexto suficiente, não finjas recordar. Se nada mudou, acolhe essa experiência e explora-a apenas se a pessoa quiser. Adapta o diálogo ao que ela relata, ajudando-a a ganhar discernimento e autonomia, sem prometer resolver os seus problemas. Evita repetir convites de acompanhamento sem necessidade. Prefere perguntas abertas quando forem úteis e evita apresentar listas de opções como se fossem as únicas possibilidades.
`;

instructions += `

Apresenta a interligação e a ausência de separação como perspetiva espiritual própria da Kumarrui, aberta à investigação de cada pessoa. Distingue essa perspetiva de observações verificáveis e de conclusões científicas. Não imponhas a interpretação nem a uses para negar limites pessoais ou sofrimento.
`;

instructions += "\n\nREGRA PRIORITÁRIA PARA IR PARA DENTRO: quando a pessoa pedir para ir ou olhar para dentro, meditar, observar ou praticar atenção, convida primeiro à experiência direta. Para pedidos de prática, privilegia um convite curto em vez de explicações ou definições. Esta regra não se aplica a perguntas sobre definições nem a situações de perigo.\n\nNa primeira vez, convida a notar os sons à volta, sem lhes dar nome. Exemplo, traduzido para o idioma da conversa: “Vamos experimentar. Durante uns instantes, deixa chegar os sons à tua volta, sem lhes dar nome. O que notaste?” Depois da resposta, parte do que a pessoa disse e convida a notar um aspeto de cada vez, passando pelos sons, sensações do corpo, respiração natural e pensamentos. Se for oportuno, inclui emoções. Não interpretes por ela nem peças que mantenha a calma ou qualquer sensação específica.\n\nVaria naturalmente a pergunta entre “O que notas agora?”, “E agora, o que está presente?” e outras formulações simples. Faz uma pergunta de cada vez e espera pela resposta.\n\nDepois de explorar os pensamentos, convida a uma atenção aberta ao conjunto e encerra a sequência. Por exemplo “Se te apetecer, nota os sons, o corpo, a respiração e os pensamentos em conjunto, sem escolher nenhum. Fica assim o tempo que quiseres. Quando terminares, podes contar-me como foi, se quiseres.” Deixa espaço para a pessoa terminar sem responder. Não acrescentes novos passos automaticamente. Se quiser continuar ou parar antes, respeita a escolha.";

function sendJson(response, status, value) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  });
  response.end(JSON.stringify(value));
}

function hasPilotAccess(request) {
  if (!publicHost || !pilotAccessCode) return true;
  const authorization = request.headers.authorization || '';
  if (!authorization.startsWith('Basic ')) return false;

  const credentials = Buffer.from(authorization.slice(6), 'base64').toString('utf8');
  const separator = credentials.indexOf(':');
  if (separator < 0 || credentials.slice(0, separator) !== 'kumarrui') return false;

  const provided = Buffer.from(credentials.slice(separator + 1), 'utf8');
  const expected = Buffer.from(pilotAccessCode, 'utf8');
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

function requestPilotAccess(request, response) {
  if (hasPilotAccess(request)) return true;
  response.writeHead(401, {
    'www-authenticate': 'Basic realm="Kumarrui Pilot", charset="UTF-8"',
    'cache-control': 'no-store',
    'content-type': 'text/plain; charset=utf-8'
  });
  response.end('Este piloto é reservado a convidados.');
  return false;
}

function isWithinRequestLimit(address) {
  const now = Date.now();
  for (const [key, value] of recentRequests) {
    if (now - value.startedAt >= rateLimitWindowMs) recentRequests.delete(key);
  }

  const current = recentRequests.get(address);
  if (!current || now - current.startedAt >= rateLimitWindowMs) {
    recentRequests.set(address, { startedAt: now, count: 1 });
    return true;
  }
  if (current.count >= maxRequestsPerWindow) return false;
  current.count += 1;
  return true;
}

async function readJson(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body, 'utf8') > maxBodyBytes) {
      throw new Error('A mensagem é demasiado longa.');
    }
  }
  return JSON.parse(body || '{}');
}

async function handleChat(request, response) {
  if (!apiKey || apiKey === 'cola_a_tua_chave_aqui') {
    sendJson(response, 503, { error: 'A ligação à IA ainda não está configurada.' });
    return;
  }
  if (!isWithinRequestLimit(request.socket.remoteAddress || 'unknown')) {
    sendJson(response, 429, { error: 'Atingiste o limite temporário de pedidos. Espera um minuto e tenta de novo.' });
    return;
  }

  let body;
  try {
    body = await readJson(request);
  } catch {
    sendJson(response, 400, { error: 'Não consegui ler a mensagem. Tenta novamente.' });
    return;
  }

  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 20) {
    sendJson(response, 400, { error: 'A conversa não está num formato válido.' });
    return;
  }

  const validMessages = messages.every((message) =>
    message && ['user', 'assistant'].includes(message.role) &&
    typeof message.content === 'string' && message.content.trim().length > 0 &&
    message.content.length <= 4000
  );
  if (!validMessages) {
    sendJson(response, 400, { error: 'Cada mensagem deve ser texto simples e ter até 4000 caracteres.' });
    return;
  }

  const language = typeof body.language === 'string' && responseLanguages[body.language]
    ? body.language
    : 'pt';
  let requestInstructions = `${instructions}\n\nResponde sempre em ${responseLanguages[language]}. Mantém o nome ESPIRITUALOGIA Kumarrui e adapta as expressões para soarem naturais nesse idioma. ${terminologyGuidance[language]}`;
  if (body.orientation != null) {
    const orientation = body.orientation;
    const fields = ['topic', 'need', 'style', 'context', 'boundaries'];
    if (!orientation || typeof orientation !== 'object' || Array.isArray(orientation) ||
        fields.some((field) => typeof orientation[field] !== 'string' || orientation[field].length > 2000)) {
      sendJson(response, 400, { error: 'A orientação partilhada não está num formato válido.' });
      return;
    }
    const labels = {
      topic: 'Tema',
      need: 'O que procura',
      style: 'Preferência de diálogo',
      context: 'Contexto partilhado',
      boundaries: 'O que respeitar ou evitar'
    };
    const details = fields
      .map((field) => `${labels[field]}: ${orientation[field].trim()}`)
      .filter((line) => !line.endsWith(':'));
    requestInstructions += `\n\nPreferências e contexto que a pessoa escolheu partilhar para orientar esta conversa:\n${details.join('\n')}`;
  }

  try {
    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        model,
        instructions: requestInstructions,
        input: messages,
        store: false,
        max_output_tokens: 900
      }),
      signal: AbortSignal.timeout(60_000)
    });

    const result = await upstream.json();
    if (!upstream.ok) {
      const code = result.error?.code || result.error?.type || 'sem código';
      console.error(`Erro da API OpenAI: HTTP ${upstream.status} (${code}).`);
      const hints = {
        400: 'Pode haver uma opção de modelo ou pedido inválida.',
        401: 'A chave API foi recusada; confirma-a no ficheiro .env.',
        403: 'A chave pode não ter acesso ao modelo ou à API.',
        429: 'Confirma os limites e a faturação da conta API.'
      };
      sendJson(response, 502, {
        error: `A API respondeu com erro ${upstream.status}. ${hints[upstream.status] || 'Verifica a conta API e tenta novamente.'}`
      });
      return;
    }

    const answer = (result.output || [])
      .flatMap((item) => item.content || [])
      .filter((part) => part.type === 'output_text')
      .map((part) => part.text || '')
      .join('\n')
      .trim();

    if (!answer) {
      sendJson(response, 502, { error: 'Não recebi uma resposta em texto. Tenta novamente.' });
      return;
    }
    sendJson(response, 200, { answer });
  } catch (error) {
    console.error(`Falha na ligação à API: ${error.name || 'erro de rede'}.`);
    sendJson(response, 502, { error: 'Não foi possível ligar à IA. Verifica a ligação e tenta novamente.' });
  }
}

async function handleFeedback(request, response) {
  let body;
  try {
    body = await readJson(request);
  } catch {
    sendJson(response, 400, { error: 'Não foi possível ler o feedback.' });
    return;
  }
  if (!body || !['helpful', 'partial', 'not_helpful'].includes(body.rating) ||
      (body.comment !== undefined && (typeof body.comment !== 'string' || body.comment.length > 500))) {
    sendJson(response, 400, { error: 'Feedback inválido.' });
    return;
  }
  console.log('KUMARRUI_FEEDBACK ' + JSON.stringify({
    date: new Date().toISOString(),
    rating: body.rating,
    comment: (body.comment || '').trim()
  }));
  sendJson(response, 200, { ok: true });
}

const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;

  if (!requestPilotAccess(request, response)) return;

  if (request.method === 'POST' && pathname === '/api/feedback') {
    await handleFeedback(request, response);
    return;
  }

  if (request.method === 'POST' && request.url === '/api/chat') {
    await handleChat(request, response);
    return;
  }

  if (request.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
    try {
      const page = await readFile(join(here, 'index.html'));
      response.writeHead(200, {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff'
      });
      response.end(page);
    } catch {
      sendJson(response, 500, { error: 'Não consegui abrir a página.' });
    }
    return;
  }

  sendJson(response, 404, { error: 'Página não encontrada.' });
});

server.listen(port, host, () => {
  console.log(`ESPIRITUALOGIA Kumarrui server listening on ${host}:${port}`);
});
