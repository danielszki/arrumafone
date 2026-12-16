import { Router, type IRouter } from "express";
import {
  SendEvaluationBody as SendEvaluationBodySchema,
  SendEvaluationResponse,
} from "@workspace/api-zod";
import type { EvaluationInput } from "@workspace/api-zod";

const router: IRouter = Router();
const RESEND_URL = "https://api.resend.com/emails";
const SUCCESS_MESSAGE =
  "Avaliação enviada com sucesso! Entraremos em contato em breve.";

const hits = new Map<string, { count: number; resetAt: number }>();
function rateLimit(ip: string, limit = 10, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();

  // Opportunistic cleanup to avoid unbounded in-memory growth.
  if (hits.size > 5000) {
    for (const [key, value] of hits) {
      if (value.resetAt <= now) hits.delete(key);
    }
  }

  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#039;",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

function buildEmailText(fields: EvaluationInput): string {
  return [
    "Nova avaliação recebida - ArrumaFone",
    "",
    `Nome: ${fields.name}`,
    `Telefone / WhatsApp: ${fields.phone}`,
    `E-mail: ${fields.email}`,
    `Aparelho: ${fields.model}`,
    `Problema / defeito: ${fields.problem}`,
    `Preferência de atendimento: ${fields.preference}`,
    `Observações: ${fields.notes || "Não informado"}`,
  ].join("\n");
}

function buildEmailHtml(fields: EvaluationInput): string {
  const rows = [
    ["Nome", fields.name],
    ["Telefone / WhatsApp", fields.phone],
    ["E-mail", fields.email],
    ["Aparelho", fields.model],
    ["Problema / defeito", fields.problem],
    ["Preferência de atendimento", fields.preference],
    ["Observações", fields.notes || "Não informado"],
  ]
    .map(
      ([label, value]) =>
        `<tr><th style="padding:8px 12px;text-align:left;vertical-align:top">${escapeHtml(label)}</th><td style="padding:8px 12px">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  return `<h1>Nova avaliação recebida - ArrumaFone</h1><table style="border-collapse:collapse">${rows}</table>`;
}

router.post("/evaluations", async (req, res): Promise<void> => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  if (!rateLimit(ip)) {
    res.status(429).json({ error: "Muitas tentativas. Tente novamente em alguns minutos." });
    return;
  }

  const parsed = SendEvaluationBodySchema.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.flatten() }, "Invalid evaluation submission");
    res.status(400).json({ error: "Preencha todos os campos obrigatórios corretamente." });
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  const recipient = process.env.EVALUATION_TO_EMAIL;
  const sender = process.env.EVALUATION_FROM_EMAIL;

  if (!apiKey || !recipient || !sender) {
    req.log.error(
      {
        hasApiKey: Boolean(apiKey),
        hasRecipient: Boolean(recipient),
        hasSender: Boolean(sender),
      },
      "Evaluation email service is not configured",
    );
    res.status(503).json({ error: "O envio de e-mail ainda não está configurado." });
    return;
  }

  const fields = parsed.data;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    const providerResponse = await fetch(RESEND_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: sender,
        to: [recipient],
        reply_to: fields.email,
        subject: "Nova avaliação recebida - ArrumaFone",
        text: buildEmailText(fields),
        html: buildEmailHtml(fields),
      }),
    }).finally(() => clearTimeout(timeout));

    if (!providerResponse.ok) {
      const providerError = await providerResponse.text();
      req.log.error(
        { status: providerResponse.status, providerError: providerError.slice(0, 500) },
        "Email provider rejected evaluation",
      );
      res.status(502).json({ error: "Não foi possível enviar a avaliação agora. Tente novamente." });
      return;
    }

    const response = SendEvaluationResponse.parse({
      success: true,
      message: SUCCESS_MESSAGE,
    });
    res.json(response);
  } catch (error) {
    req.log.error({ err: error }, "Email provider request failed");
    res.status(502).json({ error: "Não foi possível enviar a avaliação agora. Tente novamente." });
  }
});

export default router;
