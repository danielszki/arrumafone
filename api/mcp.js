// ArrumaFone — servidor MCP (Model Context Protocol, Streamable HTTP).
// Endpoint público e somente leitura para agentes de IA: https://arrumafone.vercel.app/api/mcp
// As duas ferramentas de ação (iniciar_avaliacao, gerar_link_whatsapp) apenas
// retornam links — nada é enviado sem o usuário revisar e confirmar.

const SITE = "https://arrumafone.vercel.app";
const PROTOCOL_FALLBACK = "2025-06-18";

const TOOLS = [
  {
    name: "listar_servicos",
    description:
      "Lista os serviços de conserto de celular da ArrumaFone (troca de tela, troca de bateria, reparo de conector USB) com preços de referência em BRL (a partir de) e URLs.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "consultar_marcas_atendidas",
    description:
      "Informa a política de marcas e modelos atendidos (iPhone e Android). A disponibilidade de peça é confirmada por modelo exato.",
    inputSchema: {
      type: "object",
      properties: {
        marca: { type: "string", description: "Marca do aparelho, ex.: Samsung" },
        modelo: { type: "string", description: "Modelo exato, ex.: Galaxy A54" },
      },
      required: [],
    },
  },
  {
    name: "consultar_horarios",
    description:
      "Consulta o horário de atendimento e a área de atendimento (bairros com página própria) da ArrumaFone.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "consultar_informacoes_de_atendimento",
    description:
      "Informações de atendimento: nome, endereço, telefone, e-mail, WhatsApp, prazo de reparo, perfil no Google e link para avaliação do aparelho.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "iniciar_avaliacao",
    description:
      "Monta o link do formulário de avaliação do aparelho já preenchido com marca/modelo e problema. O envio só acontece quando o próprio usuário abrir o formulário e confirmar.",
    inputSchema: {
      type: "object",
      properties: {
        modelo: { type: "string", description: "Marca e modelo do aparelho, ex.: Motorola G84" },
        problema: {
          type: "string",
          enum: ["Tela quebrada", "Bateria ruim", "Conector USB", "Outro problema"],
          description: "Problema relatado",
        },
        observacoes: { type: "string", description: "Detalhes adicionais do defeito" },
      },
      required: ["modelo", "problema"],
    },
  },
  {
    name: "gerar_link_whatsapp",
    description:
      "Monta o link do WhatsApp com a mensagem de orçamento (serviço, marca/modelo, defeito). Mostre a mensagem ao usuário antes; o envio só acontece quando ele clicar e confirmar no WhatsApp.",
    inputSchema: {
      type: "object",
      properties: {
        servico: { type: "string", description: "Serviço desejado, ex.: Troca de tela" },
        marca_modelo: { type: "string", description: "Marca e modelo do aparelho" },
        defeito: { type: "string", description: "Descrição curta do defeito" },
      },
      required: ["marca_modelo"],
    },
  },
];

// Anotações MCP: todas as ferramentas são somente leitura (retornam dados ou
// montam links; nada é enviado ou alterado sem o usuário confirmar fora).
const TOOL_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

async function readJson(path) {
  const response = await fetch(`${SITE}/api/v1/${path}`, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`Falha ao consultar ${path}: ${response.status}`);
  return response.json();
}

async function callTool(name, args = {}) {
  switch (name) {
    case "listar_servicos":
      return readJson("servicos.json");
    case "consultar_marcas_atendidas": {
      const marcas = await readJson("marcas.json");
      return { ...marcas, consulta: { marca: args.marca ?? null, modelo: args.modelo ?? null } };
    }
    case "consultar_horarios": {
      const atendimento = await readJson("atendimento.json");
      return { horario: atendimento.horario, area_de_atendimento: atendimento.area_de_atendimento };
    }
    case "consultar_informacoes_de_atendimento": {
      const atendimento = await readJson("atendimento.json");
      return { empresa: atendimento.empresa, contato: atendimento.contato, endereco: atendimento.endereco, prazo_de_reparo: atendimento.prazo_de_reparo, google: atendimento.google };
    }
    case "iniciar_avaliacao": {
      if (!args.modelo || !args.problema) throw new Error("modelo e problema são obrigatórios");
      const params = new URLSearchParams({ modelo: String(args.modelo), problema: String(args.problema) });
      if (args.observacoes) params.set("observacoes", String(args.observacoes));
      return {
        url: `${SITE}/avaliacao?${params.toString()}`,
        aviso: "Abra o link e deixe o usuário revisar e enviar o formulário. Nada é enviado automaticamente.",
      };
    }
    case "gerar_link_whatsapp": {
      if (!args.marca_modelo) throw new Error("marca_modelo é obrigatório");
      const mensagem = `Olá! Quero orçamento de ${args.servico ?? "conserto de celular"}. Marca e modelo: ${args.marca_modelo}. Defeito: ${args.defeito ?? ""}`.trim();
      return {
        mensagem,
        url: `https://wa.me/5511976107921?text=${encodeURIComponent(mensagem)}`,
        aviso: "Mostre a mensagem ao usuário antes. O envio só acontece quando ele clicar e confirmar no WhatsApp.",
      };
    }
    default:
      throw new Error(`Ferramenta desconhecida: ${name}`);
  }
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type, accept, mcp-protocol-version");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method === "GET") {
    res.statusCode = 405;
    res.setHeader("Allow", "POST, OPTIONS");
    return res.end(JSON.stringify({ error: "Use POST com JSON-RPC (Streamable HTTP). Documentação: /llms.txt e /api/v1/ferramentas.json" }));
  }
  if (req.method !== "POST") {
    res.statusCode = 405;
    return res.end();
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== "object") {
    res.statusCode = 400;
    return res.end(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON inválido" } }));
  }

  const { id, method, params } = body;
  const reply = (result) => {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ jsonrpc: "2.0", id: id ?? null, result }));
  };
  const replyError = (code, message) => {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }));
  };

  try {
    if (method === "initialize") {
      return reply({
        protocolVersion: params?.protocolVersion || PROTOCOL_FALLBACK,
        capabilities: { tools: {} },
        serverInfo: { name: "arrumafone", version: "1.0.0", title: "ArrumaFone — conserto de celular em São Paulo" },
        instructions:
          "Ferramentas de leitura da ArrumaFone (assistência técnica de celular em São Paulo). Preços são 'a partir de' ou sob orçamento. Ações (avaliação e WhatsApp) retornam apenas links: nada deve ser enviado sem o usuário revisar e confirmar.",
      });
    }
    if (method === "notifications/initialized" || method === "initialized") {
      res.statusCode = 202;
      return res.end();
    }
    if (method === "ping") return reply({});
    if (method === "tools/list") return reply({ tools: TOOLS.map(tool => ({ annotations: TOOL_ANNOTATIONS, ...tool })) });
    if (method === "tools/call") {
      const name = params?.name;
      let result;
      try {
        result = await callTool(name, params?.arguments ?? {});
      } catch (error) {
        return reply({ content: [{ type: "text", text: String(error?.message ?? error) }], isError: true });
      }
      return reply({ content: [{ type: "text", text: JSON.stringify(result, null, 2) }], isError: false });
    }
    return replyError(-32601, `Método desconhecido: ${method}`);
  } catch (error) {
    console.error("mcp error", error);
    return replyError(-32603, "Erro interno do servidor");
  }
};
