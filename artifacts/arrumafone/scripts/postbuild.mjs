import { mkdir, readFile, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = path.resolve(packageDir, "dist/public");
const configuredSiteUrl =
  process.env.VITE_PUBLIC_SITE_URL ||
  process.env.VERCEL_PROJECT_PRODUCTION_URL ||
  "https://arrumafone.vercel.app";

const siteUrl = resolveSiteUrl(
  configuredSiteUrl,
);

const homeTitle = "Conserto de celular em São Paulo (SP) | ArrumaFone";
const homeDescription =
  "Conserto de celular em São Paulo: troca de tela, bateria e conector USB em domicílio, com orçamento claro e agendamento fácil pelo WhatsApp. Peça orçamento.";

// Uma entrada por rota do SPA. `file` é o destino em dist/public e `route` a
// URL pública; canonical, og:url e sitemap usam `route`.
const pages = [
  {
    route: "/",
    file: "index.html",
    title: homeTitle,
    description: homeDescription,
    keepFaqSchema: true,
    sitemap: { changefreq: "weekly", priority: "1.0" },
  },
  {
    route: "/avaliacao",
    file: "avaliacao/index.html",
    title: "Avaliação de conserto de celular em São Paulo | ArrumaFone",
    description:
      "Solicite avaliação para conserto de celular, troca de tela, bateria ou conector em São Paulo. Informe o modelo e receba retorno por e-mail sem compromisso.",
    sitemap: { changefreq: "monthly", priority: "0.8" },
  },
  {
    route: "/troca-de-tela",
    file: "troca-de-tela/index.html",
    title: "Troca de tela de celular em São Paulo | ArrumaFone",
    description:
      "Troca de tela de celular em São Paulo, em domicílio: diagnóstico do toque, peça selecionada e teste antes de fechar. Orçamento pelo WhatsApp sem compromisso.",
    sitemap: { changefreq: "weekly", priority: "0.9" },
  },
  {
    route: "/troca-de-bateria",
    file: "troca-de-bateria/index.html",
    title: "Troca de bateria de celular em São Paulo | ArrumaFone",
    description:
      "Troca de bateria de celular em São Paulo, em domicílio, para aparelhos que desligam cedo, incham ou esquentam. Orçamento claro antes do serviço.",
    sitemap: { changefreq: "weekly", priority: "0.9" },
  },
  {
    route: "/reparo-de-conector-usb",
    file: "reparo-de-conector-usb/index.html",
    title: "Reparo de conector USB de celular em São Paulo | ArrumaFone",
    description:
      "Reparo de conector de carga (USB-C e Lightning) em São Paulo, em domicílio: diagnóstico primeiro, orçamento aprovado antes de qualquer reparo.",
    sitemap: { changefreq: "weekly", priority: "0.9" },
  },
  {
    route: "/conserto-de-celular-butanta",
    file: "conserto-de-celular-butanta/index.html",
    title: "Conserto de celular no Butantã (SP) | ArrumaFone",
    description:
      "Conserto de celular no Butantã, em domicílio, a partir da nossa base na Rua Júlio Rebollo Perez. Troca de tela, bateria e conector com hora marcada e orçamento claro.",
    sitemap: { changefreq: "weekly", priority: "0.8" },
  },
  {
    route: "/conserto-de-celular-morumbi",
    file: "conserto-de-celular-morumbi/index.html",
    title: "Conserto de celular no Morumbi (SP) | ArrumaFone",
    description:
      "Conserto de celular no Morumbi, em domicílio: troca de tela, bateria e conector USB com hora marcada, perto do Estádio, do Shopping Morumbi e da Estação São Paulo-Morumbi.",
    sitemap: { changefreq: "weekly", priority: "0.8" },
  },
  {
    route: "/conserto-de-celular-vila-sonia",
    file: "conserto-de-celular-vila-sonia/index.html",
    title: "Conserto de celular na Vila Sônia (SP) | ArrumaFone",
    description:
      "Conserto de celular na Vila Sônia, em domicílio: técnico com hora marcada no Jardim Sabiá, Monte Kemel, Conjunto Residencial Morumbi e entorno da Estação Vila Sônia.",
    sitemap: { changefreq: "weekly", priority: "0.8" },
  },
  {
    route: "/conserto-de-celular-raposo-tavares",
    file: "conserto-de-celular-raposo-tavares/index.html",
    title: "Conserto de celular no Raposo Tavares (SP) | ArrumaFone",
    description:
      "Conserto de celular no distrito Raposo Tavares, em domicílio: Cohab, Jardim Raposo Tavares, Parque Ipê e condomínios da rodovia, com orçamento aprovado antes do serviço.",
    sitemap: { changefreq: "weekly", priority: "0.8" },
  },
  {
    route: "/conserto-de-celular-pinheiros",
    file: "conserto-de-celular-pinheiros/index.html",
    title: "Conserto de celular em Pinheiros (SP) | ArrumaFone",
    description:
      "Conserto de celular em Pinheiros, em domicílio e no escritório: Estação Pinheiros, Faria Lima e Rua dos Pinheiros. Atendimento de segunda a sexta até as 22h.",
    sitemap: { changefreq: "weekly", priority: "0.8" },
  },
  {
    // Página de redirecionamento para o formulário de avaliação do Google.
    // Fica fora do sitemap e com noindex: o destino é o perfil no Google.
    route: "/avalie-no-google",
    file: "avalie-no-google/index.html",
    title: "Avalie a ArrumaFone no Google | ArrumaFone",
    description:
      "Foi atendido pela ArrumaFone? Conte sua experiência em uma avaliação no Google. Leva menos de um minuto e ajuda quem está escolhendo uma assistência.",
    robots: "noindex, follow",
  },
];

const indexPath = path.join(outputDir, "index.html");
let baseHtml = await readFile(indexPath, "utf8");
baseHtml = baseHtml.replaceAll("__SITE_URL__", siteUrl);
baseHtml = addGoogleVerification(baseHtml);
baseHtml = inlineCriticalCss(baseHtml, outputDir);

for (const page of pages) {
  let html = baseHtml;
  if (!page.keepFaqSchema) {
    html = stripFaqSchema(html);
  }
  html = html.replace(
    `<title>${homeTitle}</title>`,
    `<title>${page.title}</title>`,
  );
  html = replaceMeta(html, "name", "description", page.description);
  html = replaceMeta(html, "property", "og:title", page.title);
  html = replaceMeta(html, "property", "og:description", page.description);
  html = replaceMeta(
    html,
    "property",
    "og:url",
    `${siteUrl}${page.route === "/" ? "/" : page.route}`,
  );
  html = replaceMeta(html, "name", "twitter:title", page.title);
  html = replaceMeta(html, "name", "twitter:description", page.description);
  html = html.replace(
    `id="canonical-url" href="${siteUrl}/"`,
    `id="canonical-url" href="${siteUrl}${page.route === "/" ? "/" : page.route}"`,
  );
  if (page.robots) {
    html = replaceMeta(html, "name", "robots", page.robots);
  }

  const target = path.join(outputDir, page.file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, html);
  console.log(`built ${page.route} -> ${page.file}`);
}

const sitemapDate = new Date().toISOString().slice(0, 10);

const sitemapEntries = pages
  .filter((page) => page.sitemap)
  .map(
    (page) => `  <url>
    <loc>${siteUrl}${page.route === "/" ? "/" : page.route}</loc>
    <lastmod>${sitemapDate}</lastmod>
    <changefreq>${page.sitemap.changefreq}</changefreq>
    <priority>${page.sitemap.priority}</priority>
  </url>`,
  )
  .join("\n");

await writeFile(
  path.join(outputDir, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries}
</urlset>
`,
);

await writeFile(
  path.join(outputDir, "robots.txt"),
  `User-agent: *
Allow: /

# Agentes de IA e mecanismos de resposta — conteúdo público e factual
User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: PerplexityBot
User-agent: ClaudeBot
User-agent: Claude-Web
User-agent: Google-Extended
Allow: /

# Resumo estruturado para IAs: ${siteUrl}/llms.txt
# API pública para agentes: ${siteUrl}/api/v1/ferramentas.json e ${siteUrl}/openapi.json

Sitemap: ${siteUrl}/sitemap.xml
`,
);

function resolveSiteUrl(value) {
  const trimmed = value.trim().replace(/\/+$/, "");
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  return new URL(withProtocol).origin;
}

function replaceMeta(html, attribute, name, content) {
  const escapedContent = content.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  const pattern = new RegExp(
    `(<meta\\s+${attribute}="${name}"\\s+content=")[^"]*(")`,
  );
  return html.replace(pattern, `$1${escapedContent}$2`);
}

function addGoogleVerification(html) {
  const token = process.env.VITE_GOOGLE_SITE_VERIFICATION?.trim();
  if (!token) return html;

  const safeToken = token.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  return html.replace(
    "</head>",
    `    <meta name="google-site-verification" content="${safeToken}" />\n  </head>`,
  );
}

function stripFaqSchema(html) {
  return html.replace(
    /<!-- FAQ_SCHEMA_START -->[\s\S]*?<!-- FAQ_SCHEMA_END -->\s*/,
    "",
  );
}

// Inline o CSS construído no HTML para eliminar o recurso bloqueante de
// renderização; o arquivo continua disponível para cache em navegações futuras.
function inlineCriticalCss(html, outDir) {
  const linkMatch = html.match(
    /<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/,
  );
  if (!linkMatch) return html;
  const cssPath = path.join(outDir, linkMatch[1].replace(/^\//, ""));
  try {
    const css = readFileSync(cssPath, "utf8");
    return html.replace(linkMatch[0], `<style>${css}</style>`);
  } catch {
    return html;
  }
}
