import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { TooltipProvider } from '@/components/ui/tooltip';
import { track } from '@/lib/analytics';
import {
  ArrowRight,
  BatteryCharging,
  Check,
  ChevronDown,
  Clock3,
  House,
  MapPin,
  Menu,
  MessageCircle,
  MonitorSmartphone,
  Phone,
  ShieldCheck,
  Smartphone,
  Star,
  Usb,
  X,
} from 'lucide-react';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();
const WHATSAPP_URL = 'https://wa.me/5511976107921';
const PHONE_LABEL = '(11) 97610-7921';
const ADDRESS = 'Rua Júlio Rebollo Perez, 322 — Butantã, São Paulo - SP';
const ADDRESS_QUERY = encodeURIComponent('Rua Julio Rebollo Perez, 322, São Paulo, SP, Brasil');
const MAP_DIRECTIONS_URL = `https://www.google.com/maps/search/?api=1&query=${ADDRESS_QUERY}`;
const EVALUATION_API_URL = (
  import.meta.env.VITE_EVALUATION_API_URL || '/api'
).replace(/\/$/, '');

const MAP_CENTER = [-23.5883201, -46.7371423] as [number, number];

const GOOGLE_PLACE_ID = 'ChIJX7J6abtXzpQRYMFx5xrklP4';
const GOOGLE_PROFILE_URL = `https://www.google.com/maps/place/?q=place_id:${GOOGLE_PLACE_ID}`;
const GOOGLE_REVIEW_URL = `https://search.google.com/local/writereview?placeid=${GOOGLE_PLACE_ID}`;

// Link de WhatsApp com mensagem pré-preenchida (contexto do serviço/página).
const waLink = (mensagem: string) => `https://wa.me/5511976107921?text=${encodeURIComponent(mensagem)}`;

// Dados estruturados por página (Schema.org) — renderizados no HTML para crawlers e IAs.
function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

const BREADCRUMB_HOME = { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://arrumafone.vercel.app/' };
const jsonLdFaq = (faq: { q: string; a: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map(item => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })),
});

const PAGE_META: Record<string, { title: string; description: string; noindex?: boolean }> = {
  '/': {
    title: 'Conserto de celular em São Paulo (SP) | ArrumaFone',
    description: 'Conserto de celular em São Paulo: troca de tela, bateria e conector USB em domicílio, com orçamento claro e agendamento fácil pelo WhatsApp. Peça orçamento.',
  },
  '/avaliacao': {
    title: 'Avaliação de conserto de celular em São Paulo | ArrumaFone',
    description: 'Solicite avaliação para conserto de celular, troca de tela, bateria ou conector em São Paulo. Informe o modelo e receba retorno por e-mail sem compromisso.',
  },
  '/troca-de-tela': {
    title: 'Troca de tela de celular em São Paulo | ArrumaFone',
    description: 'Troca de tela de celular em São Paulo, em domicílio: diagnóstico do toque, peça selecionada e teste antes de fechar. Orçamento pelo WhatsApp sem compromisso.',
  },
  '/troca-de-bateria': {
    title: 'Troca de bateria de celular em São Paulo | ArrumaFone',
    description: 'Troca de bateria de celular em São Paulo, em domicílio, para aparelhos que desligam cedo, incham ou esquentam. Orçamento claro antes do serviço.',
  },
  '/reparo-de-conector-usb': {
    title: 'Reparo de conector USB de celular em São Paulo | ArrumaFone',
    description: 'Reparo de conector de carga (USB-C e Lightning) em São Paulo, em domicílio: diagnóstico primeiro, orçamento aprovado antes de qualquer reparo.',
  },
  '/conserto-de-celular-butanta': {
    title: 'Conserto de celular no Butantã (SP) | ArrumaFone',
    description: 'Conserto de celular no Butantã, em domicílio, a partir da nossa base na Rua Júlio Rebollo Perez. Troca de tela, bateria e conector com hora marcada e orçamento claro.',
  },
  '/conserto-de-celular-morumbi': {
    title: 'Conserto de celular no Morumbi (SP) | ArrumaFone',
    description: 'Conserto de celular no Morumbi, em domicílio: troca de tela, bateria e conector USB com hora marcada, perto do Estádio, do Shopping Morumbi e da Estação São Paulo-Morumbi.',
  },
  '/conserto-de-celular-vila-sonia': {
    title: 'Conserto de celular na Vila Sônia (SP) | ArrumaFone',
    description: 'Conserto de celular na Vila Sônia, em domicílio: técnico com hora marcada no Jardim Sabiá, Monte Kemel, Conjunto Residencial Morumbi e entorno da Estação Vila Sônia.',
  },
  '/conserto-de-celular-raposo-tavares': {
    title: 'Conserto de celular no Raposo Tavares (SP) | ArrumaFone',
    description: 'Conserto de celular no distrito Raposo Tavares, em domicílio: Cohab, Jardim Raposo Tavares, Parque Ipê e condomínios da rodovia, com orçamento aprovado antes do serviço.',
  },
  '/conserto-de-celular-pinheiros': {
    title: 'Conserto de celular em Pinheiros (SP) | ArrumaFone',
    description: 'Conserto de celular em Pinheiros, em domicílio e no escritório: Estação Pinheiros, Faria Lima e Rua dos Pinheiros. Atendimento de segunda a sexta até as 22h.',
  },
  '/avalie-no-google': {
    title: 'Avalie a ArrumaFone no Google | ArrumaFone',
    description: 'Foi atendido pela ArrumaFone? Conte sua experiência em uma avaliação no Google. Leva menos de um minuto e ajuda quem está escolhendo uma assistência.',
    noindex: true,
  },
};

function updateMeta(path: string) {
  const normalized = path.length > 1 ? path.replace(/\/+$/, '') : path;
  const meta = PAGE_META[normalized] ?? PAGE_META['/'];
  const base = (import.meta.env.VITE_PUBLIC_SITE_URL || window.location.origin).replace(/\/$/, '');
  const url = `${base}${normalized === '/' ? '/' : normalized}`;
  const image = `${base}/og-image.webp`;
  document.title = meta.title;
  const set = (selector: string, value: string, attr = 'content') => {
    const node = document.querySelector(selector);
    if (node) node.setAttribute(attr, value);
  };
  set('meta[name="description"]', meta.description);
  set('link[rel="canonical"]', url, 'href');
  set('meta[name="robots"]', meta.noindex ? 'noindex, follow' : 'index, follow');
  set('meta[property="og:title"]', meta.title);
  set('meta[property="og:description"]', meta.description);
  set('meta[property="og:url"]', url);
  set('meta[property="og:image"]', image);
  set('meta[name="twitter:title"]', meta.title);
  set('meta[name="twitter:description"]', meta.description);
  set('meta[name="twitter:image"]', image);
}

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-3" data-testid="brand-arrumafone">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#57ddd0]/50 bg-[#153c46] shadow-[0_0_0_4px_rgba(84,216,204,.06)]">
        <Smartphone size={20} strokeWidth={2.3} className="text-[#71e5d7]" />
        <span className="absolute bottom-[7px] h-1 w-1 rounded-full bg-[#f6bd73]" />
      </span>
      {!compact && (
        <span className="font-display text-[18px] font-bold tracking-[-.04em] text-[#f1f8f6]">
          Arruma<span className="text-[#62ddd1]">Fone</span>
        </span>
      )}
    </span>
  );
}

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="relative z-30 border-b border-white/[.07] bg-[#0e1a2b]/90 backdrop-blur-md">
      <div className="container-narrow flex h-[76px] items-center justify-between">
        <Link href="/" className="no-underline" data-testid="link-logo-home">
          <BrandMark />
        </Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Navegação principal">
          <a href="#servicos" className="text-[16px] font-semibold text-[#a1b3bc] transition-colors hover:text-[#70e0d2]" data-testid="link-services">Serviços</a>
          <a href="#como-funciona" className="text-[16px] font-semibold text-[#a1b3bc] transition-colors hover:text-[#70e0d2]" data-testid="link-how-it-works">Como funciona</a>
          <a href="#depoimentos" className="text-[16px] font-semibold text-[#a1b3bc] transition-colors hover:text-[#70e0d2]" data-testid="link-reviews">Avaliações</a>
          <a href="#duvidas" className="text-[16px] font-semibold text-[#a1b3bc] transition-colors hover:text-[#70e0d2]" data-testid="link-faq">Dúvidas</a>
        </nav>
        <div className="hidden items-center gap-4 md:flex">
          <a href={`tel:+5511976107921`} className="flex items-center gap-2 text-[16px] font-semibold text-[#a1b3bc] hover:text-[#f1f8f6]" data-testid="link-phone-header">
            <Phone size={15} /> {PHONE_LABEL}
          </a>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="whatsapp-cta shine-button flex items-center gap-2 rounded-full px-5 py-3 text-[16px] font-bold" data-testid="link-whatsapp-header">
            <MessageCircle size={15} /> Falar pelo WhatsApp
          </a>
        </div>
        <a href={`tel:+5511976107921`} className="call-relevo flex h-12 w-12 items-center justify-center rounded-full border border-[#2d4a53] text-[#62ddd1] md:hidden" aria-label="Ligar para a ArrumaFone" data-testid="link-mobile-call" data-cta="principal"><Phone size={19} /></a>
        <button type="button" onClick={() => setMenuOpen(!menuOpen)} className="rounded-lg p-3 text-[#d8ebe8] md:hidden" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} data-testid="button-mobile-menu">
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {menuOpen && (
        <nav className="border-t border-white/[.07] bg-[#111f31] px-5 py-5 md:hidden" aria-label="Menu mobile">
          <div className="container-narrow flex flex-col gap-5">
            <a href="#servicos" onClick={() => setMenuOpen(false)} className="text-[16px] font-semibold text-[#b4c7cc]" data-testid="mobile-link-services">Serviços</a>
            <a href="#como-funciona" onClick={() => setMenuOpen(false)} className="text-[16px] font-semibold text-[#b4c7cc]" data-testid="mobile-link-how">Como funciona</a>
            <a href="#depoimentos" onClick={() => setMenuOpen(false)} className="text-[16px] font-semibold text-[#b4c7cc]" data-testid="mobile-link-reviews">Avaliações</a>
            <a href="#duvidas" onClick={() => setMenuOpen(false)} className="text-[16px] font-semibold text-[#b4c7cc]" data-testid="mobile-link-faq">Dúvidas</a>
            <a href={`tel:+5511976107921`} className="flex w-fit items-center gap-2 rounded-full border border-[#2d4a53] px-5 py-3 text-[16px] font-bold text-[#62ddd1]" data-testid="mobile-link-phone"><Phone size={15} /> Ligar: {PHONE_LABEL}</a>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="whatsapp-cta flex w-fit items-center gap-2 rounded-full px-5 py-3 text-[16px] font-bold" data-testid="mobile-link-whatsapp">Falar pelo WhatsApp <ArrowRight size={15} /></a>
          </div>
        </nav>
      )}
    </header>
  );
}

function PhoneIllustration() {
  return (
    <div className="relative mx-auto h-[410px] w-[350px] sm:h-[470px] sm:w-[420px]" aria-label="Celular realista sendo cuidado por um técnico">
      <div className="absolute left-1/2 top-1/2 h-[310px] w-[310px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#5edbd1]/20 bg-[#183245] shadow-[0_0_0_20px_rgba(84,216,204,.025),0_0_70px_rgba(84,216,204,.11)] sm:h-[370px] sm:w-[370px]" />
      <div className="orbit absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#60c9c1]/25 sm:h-[420px] sm:w-[420px]">
        <span className="absolute -right-1 top-1/2 h-3 w-3 rounded-full bg-[#f5bc72] shadow-[0_0_0_7px_rgba(245,188,114,.1)]" />
        <span className="absolute -left-1 top-1/4 h-2 w-2 rounded-full bg-[#5edbd1]" />
      </div>
      <div className="phone-float absolute shadow-[0_24px_40px_rgba(0,0,0,.45)] left-1/2 top-1/2 h-[278px] w-[132px] -translate-x-1/2 -translate-y-1/2 rotate-[4deg] overflow-hidden rounded-[24px]">
        <img src="data:image/jpeg;base64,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" alt="Smartphone realista com a tela escura em tons de azul" className="h-full w-full object-cover" />
      </div>
      <div className="absolute left-1 top-[92px] flex items-center gap-2 rounded-xl border border-[#77e0d3]/20 bg-[#19394a]/90 px-3 py-2 shadow-xl backdrop-blur">
        <ShieldCheck size={16} className="text-[#72e1d5]" />
        <span className="text-[13px] font-bold text-[#d3ebe7]">Cuidado de verdade</span>
      </div>
      <div className="absolute bottom-[52px] right-0 flex items-center gap-2 rounded-xl border border-[#f5bc72]/20 bg-[#263344]/95 px-3 py-2 shadow-xl backdrop-blur">
        <Clock3 size={15} className="text-[#f5bc72]" />
        <span className="text-[13px] font-bold text-[#d3ebe7]">No seu tempo</span>
      </div>
    </div>
  );
}

const services = [
  { icon: MonitorSmartphone, slug: 'troca-de-tela', title: 'Troca de tela para celular', copy: 'Substituição da tela com diagnóstico do toque e acabamento cuidadoso.', tag: 'Mais procurado' },
  { icon: BatteryCharging, slug: 'troca-de-bateria', title: 'Troca de bateria de celular', copy: 'Mais autonomia para o seu dia, com avaliação da bateria do aparelho.', tag: 'Dia a dia' },
  { icon: Usb, slug: 'reparo-de-conector-usb', title: 'Reparo de conector USB', copy: 'Diagnóstico do conector de carga para identificar falhas de conexão.', tag: 'Diagnóstico' },
];

// Fotos reais de trabalhos (do perfil da ArrumaFone no Google Maps) — nunca banco de imagens.
const jobPhotos = [
  { src: '/fotos/bancada-de-trabalho-580.jpg', width: 580, height: 346, alt: 'Bancada de trabalho da ArrumaFone com mat antiestático, multímetro, fonte e dois celulares em reparo', caption: 'A bancada completa vai até você: mat antiestático, multímetro e ferramenta profissional.' },
  { src: '/fotos/aparelho-aberto-580.jpg', width: 580, height: 326, alt: 'Celular Motorola aberto sobre o mat azul da bancada, com tampa traseira e componentes à mostra durante o reparo', caption: 'Aparelho aberto para reparo — você acompanha cada etapa.' },
  { src: '/fotos/letreiro-arrumafone-580.jpg', width: 580, height: 436, alt: 'Letreiro iluminado da ArrumaFone com desenho de celular e as palavras Conserto Celular', caption: 'ArrumaFone: conserto de celular em São Paulo.' },
  { src: '/fotos/teste-antes-de-entregar-580.jpg', width: 580, height: 770, alt: 'Técnico segurando celular ligando com o logotipo Powered by Android sobre a bancada, em teste final', caption: 'Nada é entregue sem teste: o aparelho liga e passa por tudo antes de voltar para você.' },
];

const servicePhotos: Record<string, { src: string; alt: string; width: number; height: number }> = {
  'troca-de-tela': { src: '/fotos/teste-antes-de-entregar-580.jpg', alt: 'Celular com a tela trocada ligando na bancada, no teste final', width: 580, height: 770 },
  'troca-de-bateria': { src: '/fotos/bancada-de-trabalho-580.jpg', alt: 'Bancada com mat antiestático e ferramentas pronta para a troca de bateria', width: 580, height: 346 },
  'reparo-de-conector-usb': { src: '/fotos/aparelho-aberto-580.jpg', alt: 'Aparelho aberto sobre a bancada durante o reparo do conector de carga', width: 580, height: 326 },
};

function ServiceCard({ service, index }: { service: typeof services[number]; index: number }) {
  const photo = servicePhotos[service.slug];
  return (
    <article className="group relative flex flex-col items-center overflow-hidden rounded-[22px] border border-[#2a4650] bg-[#132638] text-center transition-all duration-300 hover:-translate-y-1 hover:border-[#58d8cd]/60 hover:bg-[#173143]" data-testid={`card-service-${index}`}>
      {photo && <figure className="-mb-2 w-full overflow-hidden"><img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" className="h-[150px] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" /></figure>}
      <div className="flex w-full flex-col items-center gap-3 px-6 pt-5">
        <span className="rounded-full border border-[#35535a] px-2.5 py-1 text-[13px] font-bold uppercase tracking-[.12em] text-[#8faeb0]">{service.tag}</span>
      </div>
      <h3 className="px-6 font-display text-[22px] font-bold tracking-[-.03em] text-[#eff8f4]">{service.title}</h3>
      <p className="mx-auto mt-3 max-w-[270px] px-6 text-[16px] leading-6 text-[#9eb7ba]">{service.copy}</p>
      <Link href={`/${service.slug}`} className="mx-auto mb-4 mt-8 flex w-fit items-center gap-2 py-2 text-[16px] font-bold text-[#66dcd1]" data-testid={`link-service-details-${index}`}>Ver detalhes <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" /></Link>
      <span className="absolute -bottom-12 -right-8 h-32 w-32 rounded-full border border-[#65d8cf]/10" />
    </article>
  );
}

type ServiceDetail = {
  slug: string;
  title: string;
  hero: string;
  signs: string[];
  steps: { title: string; copy: string }[];
  price: string;
  priceFrom?: string;
  photo?: { src: string; alt: string; width: number; height: number };
  faq: { q: string; a: string }[];
};

const serviceDetails: ServiceDetail[] = [
  {
    slug: 'troca-de-tela',
    title: 'Troca de tela de celular em São Paulo',
    hero: 'Tela trincada, toque falhando ou mancha no display? A ArrumaFone faz a troca de tela no endereço que você escolher, com diagnóstico antes e teste de toque e brilho antes de fechar o aparelho.',
    signs: [
      'O vidro trincou depois de uma queda, mesmo que a imagem ainda apareça',
      'O toque não responde em parte da tela ou funciona sozinho',
      'Apareceram manchas, listras ou pontos escuros no display',
      'A imagem pisca ou escurece, e só volta quando você pressiona a tela',
    ],
    steps: [
      { title: 'Você conta o que aconteceu', copy: 'Pela avaliação rápida ou pelo WhatsApp, informe o modelo exato e o defeito. Respondemos com a disponibilidade da peça.' },
      { title: 'Orçamento antes de qualquer cobrança', copy: 'Você recebe o valor com a peça definida e decide com calma. Nada é feito sem a sua aprovação.' },
      { title: 'Troca no local, com teste', copy: 'O técnico troca a tela no endereço combinado e testa toque, brilho, câmera frontal e sensor antes de entregar.' },
    ],
    price: 'O valor depende de três fatores: o modelo do aparelho, o tipo de peça (original ou compatível) e a complexidade da abertura — um iPhone não custa o mesmo que um Android intermediário. Por isso não trabalhamos com tabela fixa: o orçamento é feito caso a caso, com a peça já definida, e o valor é fechado antes do serviço.',
    priceFrom: 'A partir de R$ 189',
    photo: { src: '/fotos/aparelho-aberto.jpg', alt: 'Celular aberto sobre a bancada durante o reparo de tela', width: 1280, height: 720 },
    faq: [
      { q: 'Quanto tempo leva a troca de tela?', a: 'Na maioria dos casos, o serviço é feito no mesmo dia, no local, dependendo da disponibilidade da peça. A previsão exata vem com o orçamento, antes de começarmos.' },
      { q: 'Vocês trocam tela de iPhone e Android?', a: 'Sim. Atendemos os principais modelos de iPhone e Android. Informe o modelo exato na avaliação para conferirmos a peça.' },
      { q: 'A tela nova tem garantia?', a: 'Sim. Usamos peças selecionadas e a cobertura da garantia é explicada no orçamento, por escrito.' },
      { q: 'E se o problema não for a tela?', a: 'O diagnóstico vem antes do reparo. Se o defeito for outro — placa ou conector, por exemplo — explicamos e não mexemos no que está bom.' },
    ],
  },
  {
    slug: 'troca-de-bateria',
    title: 'Troca de bateria de celular em São Paulo',
    hero: 'Celular que desliga com carga na tela, esquenta ou não passa de um percentual baixo? A troca de bateria é feita em domicílio, com avaliação do aparelho antes e teste de carga depois.',
    signs: [
      'O aparelho desliga sozinho mesmo com bateria na tela (30%, 20%...)',
      'A bateria está inchando e empurrando a tela',
      'O celular esquenta demais durante o uso ou na carga',
      'A carga não passa de um percentual, por mais tempo que fique no carregador',
      'A autonomia caiu de um dia para o outro, sem explicação',
    ],
    steps: [
      { title: 'Avaliação do aparelho', copy: 'Você informa o modelo e o comportamento pela avaliação rápida ou WhatsApp. Confirmamos se é bateria antes de agendar.' },
      { title: 'Orçamento com a peça definida', copy: 'Valor fechado, com garantia explicada, antes de qualquer cobrança.' },
      { title: 'Troca e teste de carga', copy: 'O técnico troca a bateria no local e testa carga, temperatura e desempenho antes de sair.' },
    ],
    price: 'O valor varia conforme o modelo do aparelho e a bateria utilizada. Alguns modelos exigem abertura mais delicada, o que muda a mão de obra. O orçamento é gratuito, sem compromisso, e o valor é aprovado por você antes do serviço.',
    priceFrom: 'A partir de R$ 149',
    photo: { src: '/fotos/teste-antes-de-entregar.jpg', alt: 'Celular sendo testado na bancada depois do serviço, antes de entregar', width: 813, height: 1080 },
    faq: [
      { q: 'Quando devo trocar a bateria?', a: 'Quando o aparelho desliga cedo, esquenta, incha ou não segura mais carga. Se houver inchaço, pare de usar e chame a gente: é caso de atenção.' },
      { q: 'Quanto tempo leva?', a: 'A maioria das trocas é feita em menos de uma hora, no local. Informamos a previsão no orçamento.' },
      { q: 'A bateria tem garantia?', a: 'Sim. A garantia da peça e do serviço é explicada no orçamento.' },
      { q: 'Preciso fazer alguma coisa depois da troca?', a: 'Entregamos o aparelho testado e explicamos os cuidados básicos de carga na hora do serviço.' },
    ],
  },
  {
    slug: 'reparo-de-conector-usb',
    title: 'Reparo de conector USB de celular em São Paulo',
    hero: 'Celular que só carrega em certa posição, com cabo solto ou sem conectar ao computador? O reparo do conector de carga começa com diagnóstico: nem sempre é preciso trocar a peça.',
    signs: [
      'O cabo só carrega se ficar em uma posição específica',
      'A entrada de carga está solta ou o cabo sai fácil',
      'O aparelho carrega e para, ou carrega muito devagar',
      'O celular não conecta ao computador',
      'A carga só funciona com um cabo, e com os outros não',
    ],
    steps: [
      { title: 'Diagnóstico primeiro', copy: 'Muitas vezes o problema é sujeira ou pena na entrada. Conferimos antes de sugerir qualquer reparo.' },
      { title: 'Orçamento aprovado por você', copy: 'Se for o conector, explicamos se o caso é limpeza, realinhamento ou troca/solda — e o valor fechado.' },
      { title: 'Reparo e teste de carga', copy: 'Consertamos no local, quando possível, e testamos carga e conexão antes de entregar.' },
    ],
    price: 'Depende do que o diagnóstico apontar: uma limpeza tem um valor, uma troca de conector (que pode exigir solda) tem outro. Você só decide depois de saber exatamente o que precisa ser feito e quanto custa — sem compromisso.',
    photo: { src: '/fotos/bancada-de-trabalho.jpg', alt: 'Bancada de trabalho da ArrumaFone com ferramentas e aparelhos em reparo', width: 1045, height: 624 },
    faq: [
      { q: 'Pode ser só sujeira na entrada?', a: 'Pode. Por isso o diagnóstico vem primeiro: se for sujeira ou pena, resolvemos sem troca de peça.' },
      { q: 'Vocês fazem solda no conector?', a: 'Depende do modelo. Em alguns aparelhos o conector é substituído; em outros, há trabalho de solda. Isso é explicado no orçamento.' },
      { q: 'Quanto tempo leva?', a: 'Varia com o tipo de reparo e o modelo. A previsão é informada antes de começarmos.' },
    ],
  },
];

function ServicePage({ detail }: { detail: ServiceDetail }) {
  useEffect(() => { updateMeta(`/${detail.slug}`); }, [detail.slug]);
  const waMsg = `Olá! Quero orçamento de ${detail.slug.replace(/-/g, ' ')}. Marca e modelo do aparelho: `;
  return (
    <div className="site-shell noise min-h-[100dvh]">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Service', name: detail.title, description: detail.hero, serviceType: detail.title, url: `https://arrumafone.vercel.app/${detail.slug}`, areaServed: { '@type': 'City', name: 'São Paulo' }, provider: { '@type': 'LocalBusiness', name: 'ArrumaFone', telephone: '+55 11 97610-7921', address: { '@type': 'PostalAddress', streetAddress: 'Rua Júlio Rebollo Perez, 322', addressLocality: 'São Paulo', addressRegion: 'SP', postalCode: '05538-010', addressCountry: 'BR' } } }} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [BREADCRUMB_HOME, { '@type': 'ListItem', position: 2, name: detail.title, item: `https://arrumafone.vercel.app/${detail.slug}` }] }} />
      <JsonLd data={jsonLdFaq(detail.faq)} />
      <SiteHeader />
      <main className="grid-lines">
        <section className="container-narrow pb-14 pt-14 sm:pb-16 sm:pt-20">
          <p className="eyebrow mb-5">Serviço</p>
          <h1 className="font-display max-w-[720px] text-[36px] font-bold leading-[1.03] tracking-[-.05em] text-[#eff8f4] sm:text-[52px]">{detail.title}</h1>
          <p className="mt-6 max-w-[580px] text-[16px] leading-7 text-[#9fb8ba]">{detail.hero}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={waLink(waMsg)} target="_blank" rel="noopener noreferrer" className="whatsapp-cta shine-button flex items-center gap-2 rounded-full px-5 py-3.5 text-[16px] font-bold" data-testid="link-service-whatsapp"><MessageCircle size={16} /> Orçamento pelo WhatsApp</a>
            <Link href="/avaliacao" className="shine-button flex items-center gap-2 rounded-full bg-[#62ddd1] px-5 py-3.5 text-[16px] font-bold text-[#0e1a2b]" data-testid="link-service-assessment">Fazer avaliação rápida <ArrowRight size={15} /></Link>
            <a href={`tel:+5511976107921`} className="flex items-center gap-2 rounded-full border border-[#2d4a53] px-5 py-3.5 text-[16px] font-bold text-[#bfd4d2] hover:border-[#548f91]" data-testid="link-service-phone"><Phone size={15} /> {PHONE_LABEL}</a>
          </div>
        </section>

        {detail.photo && (
          <section className="container-narrow pb-2">
            <figure className="overflow-hidden rounded-[22px] border border-[#263f4b]">
              <img src={detail.photo.src} alt={detail.photo.alt} width={detail.photo.width} height={detail.photo.height} loading="lazy" className="h-[230px] w-full object-cover sm:h-[330px]" />
            </figure>
          </section>
        )}

        <section className="border-y border-[#263b47] bg-[#132638] py-16" aria-label="Sinais de que você precisa deste serviço">
          <div className="container-narrow">
            <p className="eyebrow mb-5">Sinais</p>
            <h2 className="font-display max-w-[520px] text-[28px] font-bold leading-[1.08] tracking-[-.04em] text-[#eff8f4] sm:text-[36px]">Quando este serviço resolve o seu problema</h2>
            <ul className="mt-9 grid gap-3 sm:grid-cols-2">
              {detail.signs.map(sign => (
                <li key={sign} className="flex items-start gap-3 rounded-[16px] border border-[#2a4650] bg-[#101e2e] px-4 py-4 text-[16px] leading-6 text-[#c2d6d4]">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1d4550] text-[#6be1d5]"><Check size={12} /></span>
                  {sign}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-[#0e1a2b] py-16" aria-label="Como funciona">
          <div className="container-narrow">
            <p className="eyebrow mb-5">Como funciona</p>
            <h2 className="font-display max-w-[520px] text-[28px] font-bold leading-[1.08] tracking-[-.04em] text-[#eff8f4] sm:text-[36px]">Do primeiro contato ao aparelho testado</h2>
            <div className="mt-9 grid gap-4 md:grid-cols-3">
              {detail.steps.map((step, index) => (
                <article key={step.title} className="rounded-[20px] border border-[#2a4650] bg-[#132638] p-6" data-testid={`card-service-step-${index}`}>
                  <span className="font-display text-[16px] font-bold text-[#62ddd1]">0{index + 1}</span>
                  <h3 className="mt-3 font-display text-[18px] font-bold tracking-[-.02em] text-[#eff8f4]">{step.title}</h3>
                  <p className="mt-2 text-[16px] leading-6 text-[#9eb7ba]">{step.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-[#263b47] bg-[#101e2e] py-16" aria-label="Quanto custa">
          <div className="container-narrow grid gap-8 md:grid-cols-[.9fr_1.1fr]">
            <div><p className="eyebrow mb-5">Preço</p><h2 className="font-display text-[28px] font-bold leading-[1.08] tracking-[-.04em] text-[#eff8f4] sm:text-[36px]">Quanto custa</h2></div>
            <div>
              {detail.priceFrom && <p className="font-display text-[28px] font-bold tracking-[-.03em] text-[#62ddd1]" data-testid="service-price-from">{detail.priceFrom}</p>}
              <p className={`${detail.priceFrom ? 'mt-4' : ''} text-[16px] leading-7 text-[#9fb8ba]`}>{detail.price}</p>
              <a href={waLink(waMsg)} target="_blank" rel="noopener noreferrer" className="whatsapp-cta mt-6 inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-[16px] font-bold" data-testid="link-service-price-whatsapp"><MessageCircle size={16} /> Pedir orçamento grátis</a>
            </div>
          </div>
        </section>

        <section className="bg-[#0e1a2b] py-16" aria-label="Perguntas frequentes">
          <div className="container-narrow grid gap-8 md:grid-cols-[.9fr_1.1fr]">
            <div>
              <p className="eyebrow mb-5">Dúvidas</p>
              <h2 className="font-display text-[28px] font-bold leading-[1.08] tracking-[-.04em] text-[#eff8f4] sm:text-[36px]">Perguntas frequentes</h2>
              <p className="mt-4 max-w-[280px] text-[16px] leading-6 text-[#8ea7aa]">Não achou a sua? Chame no WhatsApp — a gente responde de verdade.</p>
            </div>
            <div className="space-y-3">
              {detail.faq.map(item => (
                <details key={item.q} className="group rounded-[16px] border border-[#2a4650] bg-[#132638] px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-bold text-[#e4f1ed] [&::-webkit-details-marker]:hidden">{item.q}<ChevronDown size={16} className="shrink-0 text-[#62ddd1] transition-transform group-open:rotate-180" /></summary>
                  <p className="mt-3 text-[16px] leading-6 text-[#9eb7ba]">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-[#62cfc4] py-14 text-[#102432]">
          <div className="container-narrow relative z-10 flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
            <div>
              <p className="font-display text-[13px] font-bold uppercase tracking-[.2em] text-[#14484a]">Pronto para resolver</p>
              <h2 className="mt-3 max-w-[560px] font-display text-[30px] font-bold leading-[1.04] tracking-[-.05em] sm:text-[42px]">{detail.title.replace(' em São Paulo', '')}, sem sair de casa.</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/avaliacao" className="shine-button flex items-center gap-2 rounded-full bg-[#102432] px-6 py-4 text-[16px] font-bold text-[#e4f5ef]" data-testid="link-service-bottom-assessment">Fazer avaliação gratuita <ArrowRight size={16} /></Link>
              <a href={waLink(waMsg)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full border border-[#102432]/30 px-6 py-4 text-[16px] font-bold text-[#102432]" data-testid="link-service-bottom-whatsapp"><MessageCircle size={16} /> WhatsApp</a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

type Neighborhood = {
  slug: string;
  name: string;
  h1: string;
  intro: string[];
  spots: { title: string; copy: string }[];
  faq: { q: string; a: string }[];
  photo: { src: string; alt: string; width: number; height: number };
};

// Páginas de bairro: conteúdo local real e diferente em cada uma (regra
// anti-doorway: nada de texto trocado — referências verificadas de cada região).
const neighborhoods: Neighborhood[] = [
  {
    slug: 'conserto-de-celular-butanta',
    name: 'Butantã',
    h1: 'Conserto de celular no Butantã, São Paulo',
    intro: [
      'A base da ArrumaFone fica no próprio Butantã, na Rua Júlio Rebollo Perez, 322. Quem mora, estuda ou trabalha por aqui tem o técnico mais perto possível: você combina o horário pelo WhatsApp e a gente vai até você — casa, apartamento, sala ou a entrada da USP.',
      'Atendemos o distrito inteiro: da Av. Corifeu de Azevedo Marques ao entorno da Estação Butantã (Linha 4-Amarela), da Cidade Universitária ao Instituto Butantan e as ruas em volta da Av. Vital Brasil. Como a base é aqui, encaixar horário no mesmo dia costuma ser mais simples do que em bairros mais distantes.',
    ],
    spots: [
      { title: 'USP e Cidade Universitária', copy: 'Alunos, professores e salas do campus: troca de tela, bateria ou conector com hora marcada, sem você atravessar a cidade.' },
      { title: 'Estação Butantã (Linha 4-Amarela)', copy: 'Quem pega o metrô todo dia sabe o estrago de um celular quebrado. Resolvemos no horário que couber na sua rotina.' },
      { title: 'Comércio da Av. Corifeu e Av. Vital Brasil', copy: 'Lojas, consultórios e escritórios da região: atendemos no local, no horário que menos atrapalhar o atendimento ao cliente.' },
    ],
    faq: [
      { q: 'Vocês atendem perto da USP?', a: 'Atendemos todo o distrito do Butantã, incluindo a Cidade Universitária e o entorno. É só informar o prédio ou a entrada do campus na avaliação rápida.' },
      { q: 'A loja fica no Butantã mesmo?', a: 'A base fica na Rua Júlio Rebollo Perez, 322, no Butantã. O atendimento é em domicílio: o técnico vai até você com as ferramentas.' },
      { q: 'Consigo atendimento no mesmo dia?', a: 'Como a base é no bairro, os horários mais próximos costumam sair com mais facilidade. Depende da agenda do dia — chame no WhatsApp para conferir.' },
    ],
    photo: { src: '/fotos/bancada-de-trabalho.jpg', alt: 'Bancada de trabalho da ArrumaFone com ferramentas e celulares em reparo', width: 1045, height: 624 },
  },
  {
    slug: 'conserto-de-celular-morumbi',
    name: 'Morumbi',
    h1: 'Conserto de celular no Morumbi, São Paulo',
    intro: [
      'O Morumbi é um dos pontos onde a ArrumaFone mais atende: condomínios, casas e escritórios entre o Estádio do Morumbi, o Shopping Morumbi e a Estação São Paulo-Morumbi (Linha 4-Amarela).',
      'A nossa base fica logo ali, no Butantã — o que significa hora marcada de verdade e possibilidade de encaixe no mesmo dia. Você não precisa sair de casa nem arriscar o aparelho em viagem: o técnico vai até você, testa tudo e explica o que estava errado.',
    ],
    spots: [
      { title: 'Estádio do Morumbi', copy: 'Moradores e quem trabalha na região do estádio: em dia de jogo o trânsito muda, então combinamos o horário com folga.' },
      { title: 'Shopping Morumbi e Av. Giovanni Gronchi', copy: 'Quem trabalha no shopping ou nos prédios da Av. Giovanni Gronchi pode resolver o aparelho no intervalo — com hora marcada.' },
      { title: 'Estação São Paulo-Morumbi (Linha 4)', copy: 'Rotina puxada não combina com celular quebrado. Atendemos o entorno da estação no horário que você escolher.' },
    ],
    faq: [
      { q: 'Atendem em condomínio com portaria?', a: 'Sim. Combinamos a entrega na portaria ou subimos com a autorização do condomínio, como você preferir.' },
      { q: 'Em dia de jogo no Morumbi dá para agendar?', a: 'Dá sim — só evitamos os horários de maior fluxo. Combinamos com folga pelo WhatsApp.' },
      { q: 'Quais serviços vocês fazem no Morumbi?', a: 'Troca de tela, troca de bateria e reparo de conector USB, além de diagnóstico para outros defeitos.' },
    ],
    photo: { src: '/fotos/teste-antes-de-entregar.jpg', alt: 'Celular sendo testado na bancada depois do serviço, antes de entregar', width: 813, height: 1080 },
  },
  {
    slug: 'conserto-de-celular-vila-sonia',
    name: 'Vila Sônia',
    h1: 'Conserto de celular na Vila Sônia, São Paulo',
    intro: [
      'A Vila Sônia é o distrito mais populoso da Subprefeitura do Butantã — mais de 120 mil pessoas entre o Jardim Sabiá, o Jardim Monte Kemel, o Conjunto Residencial Morumbi e o entorno da Estação Vila Sônia–Profa. Elisabeth Tenreiro, da Linha 4-Amarela.',
      'A ArrumaFone atende toda essa área com hora marcada, a partir da nossa base no Butantã. De apartamento no Conjunto Residencial Morumbi a casa no Jardim Sabiá, o técnico leva a bancada até você e o serviço é feito na sua frente.',
    ],
    spots: [
      { title: 'Estação Vila Sônia–Profa. Elisabeth Tenreiro', copy: 'Terminal de ônibus integrado, na Av. Profº Francisco Morato: se a rotina é metrô + ônibus, resolvemos no horário que você chegar em casa.' },
      { title: 'Jardim Sabiá, Monte Kemel e vizinhanças', copy: 'Bairros residenciais cheios de prédios e casas: atendimento tranquilo, com orçamento aprovado antes de qualquer cobrança.' },
      { title: 'Conjunto Residencial Morumbi', copy: 'Grande concentração de apartamentos — e de celular quebrado. Combinamos a melhor hora para não atrapalhar seu dia.' },
    ],
    faq: [
      { q: 'Vocês atendem perto da estação da Linha 4?', a: 'Sim. Atendemos todo o distrito da Vila Sônia, incluindo o entorno da Estação Vila Sônia e do terminal de ônibus.' },
      { q: 'Atendem em casa e em apartamento?', a: 'Nos dois. Em apartamento, basta combinar a autorização na portaria.' },
      { q: 'Quanto tempo leva o reparo?', a: 'Na maioria dos casos, no mesmo dia, dependendo da disponibilidade da peça. A previsão exata vem no orçamento, antes de começar.' },
    ],
    photo: { src: '/fotos/aparelho-aberto.jpg', alt: 'Celular aberto sobre a bancada durante o reparo', width: 1280, height: 720 },
  },
  {
    slug: 'conserto-de-celular-raposo-tavares',
    name: 'Raposo Tavares',
    h1: 'Conserto de celular no Raposo Tavares, São Paulo',
    intro: [
      'O distrito Raposo Tavares cresceu junto com a rodovia de mesmo nome e virou uma das áreas mais residenciais da zona oeste: condomínios e comunidades do Cohab Raposo Tavares ao Parque Ipê e ao Jardim João XXIII.',
      'A ArrumaFone cobre essa região com hora marcada a partir da nossa base no Butantã. Você não precisa pegar a Raposo ou a Eliseu de Almeida para resolver: a gente vai até você, com orçamento na mão e o serviço feito na sua frente.',
    ],
    spots: [
      { title: 'Ao longo da Rodovia Raposo Tavares (SP-270)', copy: 'Condomínios e residências do eixo da rodovia: evitamos os horários de maior fluxo e combinamos a janela com você.' },
      { title: 'Cohab Raposo Tavares e Jardim Raposo Tavares', copy: 'Bairros densos e de rotina corrida — o atendimento em domicílio evita a fila da assistência e o deslocamento.' },
      { title: 'Parque Ipê, Jardim João XXIII e vizinhanças', copy: 'Do Jardim Amaralina à Vila Borges, atendemos o distrito inteiro: troca de tela, bateria e conector com valor fechado antes.' },
    ],
    faq: [
      { q: 'Vocês atendem o distrito inteiro?', a: 'Sim, o distrito Raposo Tavares inteiro — inclusive os condomínios ao longo da rodovia.' },
      { q: 'Preciso levar o aparelho até vocês?', a: 'Não. O atendimento é em domicílio: você agenda e o técnico vai até o endereço combinado.' },
      { q: 'Em qual horário vocês atendem?', a: 'De segunda a sexta, das 8h às 22h. O horário exato é combinado pelo WhatsApp.' },
    ],
    photo: { src: '/fotos/letreiro-arrumafone.jpg', alt: 'Letreiro iluminado da ArrumaFone com as palavras Conserto Celular', width: 1280, height: 963 },
  },
  {
    slug: 'conserto-de-celular-pinheiros',
    name: 'Pinheiros',
    h1: 'Conserto de celular em Pinheiros, São Paulo',
    intro: [
      'Pinheiros é pressa e movimento: escritórios da Faria Lima, restaurantes da Rua dos Pinheiros, o corre do sábado na Feira da Benedito Calixto e o vaivém da Estação Pinheiros, que integra a Linha 4-Amarela com a Linha 9-Esmeralda.',
      'Para essa rotina, a ArrumaFone atende em domicílio e no escritório com hora marcada — inclusive depois do expediente, já que atendemos de segunda a sexta até as 22h. Troca de tela, bateria ou conector feita na sua frente, com orçamento aprovado antes.',
    ],
    spots: [
      { title: 'Estação Pinheiros (Linha 4 + Linha 9)', copy: 'Integração entre metrô e CPTM: se o celular quebra no meio dessa rotina, resolvemos no horário que você chegar.' },
      { title: 'Escritórios e coworkings da Faria Lima', copy: 'Atendimento no escritório, em um horário que não atrapalhe reuniões — o técnico vai até lá.' },
      { title: 'Rua dos Pinheiros, Benedito Calixto e Eldorado', copy: 'Quem trabalha em restaurante, loja ou shopping da região resolve o aparelho sem perder o dia.' },
    ],
    faq: [
      { q: 'Vocês atendem em escritório?', a: 'Sim. Combinamos o melhor horário e o local — sala, coworking ou recepção.' },
      { q: 'Atendem fora do horário comercial?', a: 'Atendemos de segunda a sexta, das 8h às 22h, então dá para resolver depois do expediente.' },
      { q: 'Quais serviços vocês fazem em Pinheiros?', a: 'Troca de tela, troca de bateria e reparo de conector USB, com diagnóstico antes e garantia explicada no orçamento.' },
    ],
    photo: { src: '/fotos/teste-antes-de-entregar.jpg', alt: 'Técnico testando o celular na bancada antes de entregar', width: 813, height: 1080 },
  },
];

function NeighborhoodPage({ neighborhood }: { neighborhood: Neighborhood }) {
  useEffect(() => { updateMeta(`/${neighborhood.slug}`); }, [neighborhood.slug]);
  const waMsg = `Olá! Moro em ${neighborhood.name} e quero orçamento. Marca e modelo do aparelho: `;
  return (
    <div className="site-shell noise min-h-[100dvh]">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [BREADCRUMB_HOME, { '@type': 'ListItem', position: 2, name: `Conserto de celular no ${neighborhood.name}`, item: `https://arrumafone.vercel.app/${neighborhood.slug}` }] }} />
      <JsonLd data={jsonLdFaq(neighborhood.faq)} />
      <SiteHeader />
      <main className="grid-lines">
        <section className="container-narrow pb-10 pt-14 sm:pt-20">
          <p className="eyebrow mb-5">Onde atendemos</p>
          <h1 className="font-display max-w-[720px] text-[36px] font-bold leading-[1.03] tracking-[-.05em] text-[#eff8f4] sm:text-[52px]">{neighborhood.h1}</h1>
          {neighborhood.intro.map(paragraph => (
            <p key={paragraph.slice(0, 30)} className="mt-5 max-w-[620px] text-[16px] leading-7 text-[#9fb8ba]">{paragraph}</p>
          ))}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={waLink(waMsg)} target="_blank" rel="noopener noreferrer" className="whatsapp-cta shine-button flex items-center gap-2 rounded-full px-5 py-3.5 text-[16px] font-bold" data-testid="link-neighborhood-whatsapp"><MessageCircle size={16} /> Orçamento pelo WhatsApp</a>
            <Link href="/avaliacao" className="shine-button flex items-center gap-2 rounded-full bg-[#62ddd1] px-5 py-3.5 text-[16px] font-bold text-[#0e1a2b]" data-testid="link-neighborhood-assessment">Fazer avaliação rápida <ArrowRight size={15} /></Link>
            <a href={`tel:+5511976107921`} className="flex items-center gap-2 rounded-full border border-[#2d4a53] px-5 py-3.5 text-[16px] font-bold text-[#bfd4d2] hover:border-[#548f91]" data-testid="link-neighborhood-phone"><Phone size={15} /> {PHONE_LABEL}</a>
          </div>
        </section>

        {neighborhood.photo && (
          <section className="container-narrow pb-2">
            <figure className="overflow-hidden rounded-[22px] border border-[#263f4b]">
              <img src={neighborhood.photo.src} alt={neighborhood.photo.alt} width={neighborhood.photo.width} height={neighborhood.photo.height} loading="lazy" className="h-[230px] w-full object-cover sm:h-[330px]" />
            </figure>
          </section>
        )}

        <section className="mt-12 border-y border-[#263b47] bg-[#132638] py-16" aria-label={`Atendimento no ${neighborhood.name}`}>
          <div className="container-narrow">
            <p className="eyebrow mb-5">Por aí</p>
            <h2 className="font-display max-w-[520px] text-[28px] font-bold leading-[1.08] tracking-[-.04em] text-[#eff8f4] sm:text-[36px]">Como atendemos no {neighborhood.name}</h2>
            <div className="mt-9 grid gap-4 md:grid-cols-3">
              {neighborhood.spots.map((spot, index) => (
                <article key={spot.title} className="rounded-[20px] border border-[#2a4650] bg-[#101e2e] p-6" data-testid={`card-neighborhood-spot-${index}`}>
                  <h3 className="font-display text-[17px] font-bold tracking-[-.02em] text-[#eff8f4]"><MapPin size={15} className="mr-2 inline text-[#62ddd1]" />{spot.title}</h3>
                  <p className="mt-2 text-[16px] leading-6 text-[#9eb7ba]">{spot.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#0e1a2b] py-16" aria-label="Serviços disponíveis">
          <div className="container-narrow grid gap-8 md:grid-cols-[.9fr_1.1fr]">
            <div>
              <p className="eyebrow mb-5">Serviços</p>
              <h2 className="font-display text-[28px] font-bold leading-[1.08] tracking-[-.04em] text-[#eff8f4] sm:text-[36px]">O que resolvemos no {neighborhood.name}</h2>
            </div>
            <div className="space-y-3">
              {services.map(service => (
                <Link key={service.slug} href={`/${service.slug}`} className="flex items-center justify-between gap-4 rounded-[16px] border border-[#2a4650] bg-[#132638] px-5 py-4 transition-colors hover:border-[#58d8cd]/60" data-testid={`link-neighborhood-service-${service.slug}`}>
                  <span><span className="block text-[16px] font-bold text-[#e4f1ed]">{service.title}</span><span className="mt-1 block text-[16px] text-[#8ea7aa]">{service.copy}</span></span>
                  <ArrowRight size={16} className="shrink-0 text-[#62ddd1]" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-[#263b47] bg-[#101e2e] py-16" aria-label="Perguntas frequentes">
          <div className="container-narrow grid gap-8 md:grid-cols-[.9fr_1.1fr]">
            <div>
              <p className="eyebrow mb-5">Dúvidas</p>
              <h2 className="font-display text-[28px] font-bold leading-[1.08] tracking-[-.04em] text-[#eff8f4] sm:text-[36px]">Perguntas frequentes</h2>
              <p className="mt-4 max-w-[280px] text-[16px] leading-6 text-[#8ea7aa]">Não achou a sua? Chame no WhatsApp — a gente responde de verdade.</p>
            </div>
            <div className="space-y-3">
              {neighborhood.faq.map(item => (
                <details key={item.q} className="group rounded-[16px] border border-[#2a4650] bg-[#132638] px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-1 text-[16px] font-bold text-[#e4f1ed] [&::-webkit-details-marker]:hidden">{item.q}<ChevronDown size={16} className="shrink-0 text-[#62ddd1] transition-transform group-open:rotate-180" /></summary>
                  <p className="mt-3 text-[16px] leading-6 text-[#9eb7ba]">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-[#62cfc4] py-14 text-[#102432]">
          <div className="container-narrow relative z-10 flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
            <div>
              <p className="font-display text-[13px] font-bold uppercase tracking-[.2em] text-[#14484a]">No {neighborhood.name} e região</p>
              <h2 className="mt-3 max-w-[560px] font-display text-[30px] font-bold leading-[1.04] tracking-[-.05em] sm:text-[42px]">Celular resolvido sem sair de casa.</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/avaliacao" className="shine-button flex items-center gap-2 rounded-full bg-[#102432] px-6 py-4 text-[16px] font-bold text-[#e4f5ef]" data-testid="link-neighborhood-bottom-assessment">Fazer avaliação gratuita <ArrowRight size={16} /></Link>
              <a href={waLink(waMsg)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full border border-[#102432]/30 px-6 py-4 text-[16px] font-bold text-[#102432]" data-testid="link-neighborhood-bottom-whatsapp"><MessageCircle size={16} /> WhatsApp</a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function Home() {
  useEffect(() => { updateMeta('/'); }, []);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const faqs = [
    ['Vocês atendem em quais regiões?', 'Atendemos São Paulo e regiões próximas. Envie seu endereço pelo WhatsApp para confirmarmos a disponibilidade e o deslocamento.'],
    ['Quanto tempo leva o reparo?', 'Na maioria dos casos, no mesmo dia, dependendo da disponibilidade da peça. Na avaliação, confirmamos a previsão antes de começar — sem surpresa no meio do caminho.'],
    ['A peça tem garantia?', 'Sim. Usamos peças selecionadas e explicamos a cobertura da garantia do serviço no orçamento.'],
    ['O atendimento é realmente em casa?', 'Sim. Combinamos o melhor horário e levamos as ferramentas necessárias até você. Em alguns casos, indicamos a retirada segura do aparelho.'],
    ['Como faço para pedir um orçamento?', 'Preencha a avaliação rápida ou chame no WhatsApp. Uma pessoa da equipe responde com os próximos passos.'],
    ['Vocês mexem em iPhone e Android?', 'Atendemos os principais modelos de iPhone e Android. Informe o modelo exato para avaliarmos a peça correta.'],
  ];
  return (
    <div className="site-shell noise min-h-[100dvh]">
      <SiteHeader />
      <main>
        <section className="relative grid-lines">
          <div className="container-narrow grid min-h-[650px] items-center gap-8 pb-16 pt-14 md:grid-cols-[1.05fr_.95fr] md:pb-16 md:pt-12">
            <div className="reveal relative z-10">
              <div className="eyebrow mb-6 flex items-center gap-3"><span className="h-px w-8 bg-[#5edbd1]" /> Assistência em domicílio</div>
              <h1 className="font-display max-w-[650px] text-[45px] font-bold leading-[.98] tracking-[-.065em] text-[#f0f8f5] sm:text-[62px] lg:text-[76px]">Conserto de celular em São Paulo. <br /><span className="text-[#62ddd1]">Nota 5,0 no Google.</span></h1>
              <p className="mt-7 max-w-[475px] text-[17px] leading-7 text-[#a9bec1]">Tela, bateria e conector USB consertados onde você estiver.</p>
              <figure className="mt-5 overflow-hidden rounded-[20px] border border-[#2a4650]" data-testid="hero-photo">
                <img src="/fotos/aparelho-aberto-580.jpg" alt="Celular aberto sobre a bancada durante o reparo" width={580} height={326} className="h-[130px] w-full object-cover sm:h-[138px]" />
              </figure>
              <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <Link href="/avaliacao" className="shine-button cta-relevo flex items-center gap-3 rounded-full bg-[#62ddd1] px-6 py-4 text-[16px] font-bold text-[#0e1a2b]" data-testid="link-start-assessment" data-cta>Avaliar meu aparelho <ArrowRight size={17} /></Link>
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="whatsapp-cta shine-button flex items-center gap-2 rounded-full px-5 py-3 text-[16px] font-bold" data-testid="link-hero-whatsapp" data-cta><MessageCircle size={16} /> Falar pelo WhatsApp</a>
              </div>
            </div>
            <div className="reveal reveal-delay-2 relative z-10 md:pl-4"><PhoneIllustration /></div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[#0e1a2b] to-transparent" />
        </section>

        <section className="relative bg-[#0e1a2b] pb-24 pt-8" id="servicos">
          <div className="container-narrow">
            <div className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div><p className="eyebrow mb-4">O que a gente resolve</p><h2 className="font-display max-w-[560px] text-[35px] font-bold leading-[1.05] tracking-[-.05em] text-[#eef8f4] sm:text-[46px]">Problema no celular não precisa parar seu dia.</h2></div>
              <p className="max-w-[260px] text-[16px] leading-5 text-[#8ea7aa]">Diagnóstico claro, peça adequada e um cuidado que você percebe no primeiro contato.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-[1.2fr_1fr_1fr]">{services.map((service, index) => <ServiceCard key={service.title} service={service} index={index} />)}</div>
          </div>
        </section>

        <section className="relative z-10 -mt-6 rounded-t-[28px] bg-[#132638] py-7 shadow-[0_-24px_60px_rgba(2,8,17,.35)]">
          <div className="container-narrow grid gap-6 sm:grid-cols-3">
            <div className="flex items-center gap-4"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1c4652] text-[#62ddd1]"><House size={19} /></span><div><p className="text-[16px] font-bold text-[#e1f0ed]">Atendimento em domicílio</p><p className="mt-1 text-[13px] text-[#8eaaad]">São Paulo e região</p></div></div>
            <div className="flex items-center gap-4"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1c4652] text-[#62ddd1]"><ShieldCheck size={19} /></span><div><p className="text-[16px] font-bold text-[#e1f0ed]">Transparência do começo ao fim</p><p className="mt-1 text-[13px] text-[#8eaaad]">Você aprova antes de reparar</p></div></div>
            <div className="flex items-center gap-4"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#3f3c33] text-[#f5bc72]"><Clock3 size={19} /></span><div><p className="text-[16px] font-bold text-[#e1f0ed]">Agilidade de verdade</p><p className="mt-1 text-[13px] text-[#8eaaad]">Horários que cabem na sua rotina</p></div></div>
          </div>
        </section>

        <section className="bg-[#101e2e] py-24" id="como-funciona">
          <div className="container-narrow">
            <div className="grid gap-14 md:grid-cols-[.8fr_1.2fr]">
              <div><p className="eyebrow mb-5">Como funciona</p><h2 className="font-display text-[38px] font-bold leading-[1.03] tracking-[-.05em] text-[#eff8f4] sm:text-[51px]">Você chama. <br /><span className="text-[#62ddd1]">A gente cuida.</span></h2><p className="mt-6 max-w-[340px] text-[16px] leading-7 text-[#91aaad]">Um processo simples para você não perder tempo, nem ficar com dúvidas.</p><Link href="/avaliacao" className="mt-8 inline-flex items-center gap-2 py-2 text-[16px] font-bold text-[#62ddd1]" data-testid="link-how-assessment">Começar avaliação <ArrowRight size={15} /></Link></div>
              <div className="relative">
                <div className="absolute bottom-10 left-[21px] top-[-28px] w-px bg-gradient-to-b from-[#5edbd1] via-[#5edbd1]/30 to-transparent" />
                {[['01', 'Conte o que aconteceu', 'Preencha uma avaliação rápida com o modelo e o problema do aparelho.'], ['02', 'A gente combina o melhor horário', 'Conversamos pelo WhatsApp, confirmamos a região e explicamos as opções.'], ['03', 'Seu celular volta a funcionar', 'O técnico vai até você com as ferramentas e o cuidado necessários.']].map(([number, title, copy]) => (
                  <div key={number} className="relative mb-9 flex gap-7 last:mb-0" data-testid={`step-${number}`}>
                    <span className="relative z-10 flex h-[43px] w-[43px] shrink-0 items-center justify-center rounded-full border border-[#5edbd1]/50 bg-[#122638] font-display text-[16px] font-bold text-[#62ddd1]">{number}</span>
                    <div className="pt-1"><h3 className="font-display text-[20px] font-bold tracking-[-.03em] text-[#edf8f4]">{title}</h3><p className="mt-2 max-w-[360px] text-[16px] leading-6 text-[#8ea7aa]">{copy}</p></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="seam-diagonal bg-[#d4e7df] py-16 text-[#132536]" aria-label="Área de atendimento">
          <div className="w-full grid gap-10 md:grid-cols-[1fr_1fr] px-6 sm:px-12 lg:px-24 items-center">
            <div className="overflow-hidden rounded-[24px] border border-[#a9cbc3] bg-[#bddbd2] w-full max-w-[600px]" data-testid="map-area">
              <div id="mapa" className="h-[300px] w-full sm:h-[360px]" />
              <a href={MAP_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="block bg-[#e3f0e9] px-4 py-3 text-center text-[16px] font-bold text-[#255355] hover:bg-white" data-testid="link-google-maps">
                <MapPin size={15} className="mr-2 inline text-[#0d5f58]" />Abrir endereço no Google Maps
              </a>
            </div>
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-full bg-[#a9cbc3] text-[#132536]"><MapPin size={18} /></div>
                <div>
                  <p className="font-bold text-[#132536]">Endereço</p>
                  <p className="text-[#4a6b6e] leading-5">{ADDRESS}</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-full bg-[#a9cbc3] text-[#132536]"><Phone size={18} /></div>
                <div>
                  <p className="font-bold text-[#132536]">Telefone</p>
                  <a href={`tel:+5511976107921`} className="inline-flex min-h-[44px] items-center text-[#0d5f58] font-semibold hover:underline">{PHONE_LABEL}</a>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-full bg-[#a9cbc3] text-[#132536]"><MessageCircle size={18} /></div>
                <div>
                  <p className="font-bold text-[#132536]">WhatsApp</p>
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center text-[#0d5f58] font-semibold hover:underline">Falar pelo WhatsApp</a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="seam-diagonal-inv bg-[#0e1a2b] py-20" id="trabalhos" aria-label="Trabalhos reais">
          <div className="container-narrow">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div><p className="eyebrow mb-4">Nossa bancada</p><h2 className="font-display text-[32px] font-bold leading-[1.05] tracking-[-.05em] text-[#eff8f4] sm:text-[42px]">Trabalhos de verdade, <br /><span className="text-[#62ddd1]">sem foto de banco de imagens.</span></h2></div>
              <a href={GOOGLE_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 py-2 text-[16px] font-bold text-[#66dcd1] hover:underline" data-testid="link-more-photos">Ver mais fotos no perfil do Google <ArrowRight size={14} /></a>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-4">
              {jobPhotos.map(photo => (
                <figure key={photo.src} className="overflow-hidden rounded-[18px] border border-[#263f4b] bg-[#142536]" data-testid={`photo-${photo.src.split('/').pop()?.replace('.jpg', '')}`}>
                  <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" className="h-[190px] w-full object-cover sm:h-[240px]" />
                  <figcaption className="px-4 py-3 text-[13px] leading-5 text-[#8ea7aa]">{photo.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="relative z-10 -mt-6 rounded-t-[28px] bg-[#101e2e] py-24 shadow-[0_-24px_60px_rgba(2,8,17,.35)]" id="depoimentos">
          <div className="container-narrow">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="eyebrow mb-4">Clientes</p><h2 className="font-display text-[37px] font-bold tracking-[-.05em] text-[#eff8f4] sm:text-[49px]">Cuidado que dá <br /><span className="text-[#62ddd1]">para recomendar.</span></h2></div><a href={GOOGLE_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[#f5bc72] hover:underline" data-testid="link-google-rating"><Star size={17} fill="currentColor" /><span className="font-display text-[19px] font-bold">5,0</span><span className="text-[16px] text-[#91aaad]">no Google · 1 avaliação</span></a></div>
            <article className="mt-12 rounded-[22px] border border-[#58d8cd]/35 bg-[#12303c] p-7" data-testid="review-google">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#28515a] font-display text-[16px] font-bold text-[#73dfd4]">TO</span>
                  <div>
                    <p className="text-[16px] font-bold text-[#e4f1ed]">Tamir Oliveira</p>
                    <p className="text-[13px] text-[#7e9b9e]">No Google</p>
                  </div>
                </div>
                <div className="flex gap-1 text-[#f5bc72]">{[1, 2, 3, 4, 5].map(star => <Star key={star} size={14} fill="currentColor" />)}</div>
              </div>
              <p className="mt-5 max-w-[62ch] text-[16px] leading-7 text-[#d1e1de]">“Meu fone caiu na água […]. O Daniel me atendeu cedo, numa segunda-feira. Ele é um excelente profissional!!”</p>
              <p className="mt-4 rounded-xl border border-[#28434b] bg-[#0e2231] px-4 py-3 text-[16px] leading-5 text-[#9fb8ba]"><span className="font-bold text-[#73dfd4]">Resposta da ArrumaFone:</span> “Eu que agradeço Tamir. Ótima viagem pra você!”</p>
              <a href={GOOGLE_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 py-2 text-[16px] font-bold text-[#66dcd1] hover:underline" data-testid="link-review-google">Ver no Google <ArrowRight size={13} /></a>
            </article>
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {[['“Carregava mal há semanas. Resolveram no mesmo dia.”', 'Rafael M.', 'Mooca'], ['“O atendimento em casa fez toda diferença. Orçamento claro.”', 'Camila R.', 'Pinheiros']].map(([quote, name, place], index) => <article key={name} className="flex flex-col items-center rounded-[20px] border border-[#263f4b] bg-[#142536] p-6 text-center" data-testid={`review-${index}`}><div className="mb-7 flex gap-1 text-[#f5bc72]">{[1, 2, 3, 4, 5].map(star => <Star key={star} size={13} fill="currentColor" />)}</div><p className="min-h-[105px] text-[16px] leading-6 text-[#d1e1de]">{quote}</p><div className="mt-7 flex items-center gap-3 border-t border-[#28434b] pt-5"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#28515a] font-display text-[13px] font-bold text-[#73dfd4]">{name.split(' ').map(part => part[0]).join('')}</span><div><p className="text-[16px] font-bold text-[#e4f1ed]">{name}</p><p className="text-[13px] text-[#7e9b9e]">{place}, São Paulo</p></div></div></article>)}
            </div>
            <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-[20px] border border-[#2a4650] bg-[#132638] p-6 sm:flex-row sm:items-center">
              <div><p className="font-display text-[18px] font-bold text-[#eff8f4]">Já foi atendido? Deixe sua avaliação.</p></div>
              <Link href="/avalie-no-google" className="shine-button cta-relevo flex shrink-0 items-center gap-2 rounded-full bg-[#62ddd1] px-5 py-3 text-[16px] font-bold text-[#0e1a2b]" data-testid="link-review-cta" data-cta>Avaliar no Google <Star size={14} fill="currentColor" /></Link>
            </div>
          </div>
        </section>

        <section className="relative z-10 -mt-6 rounded-t-[28px] bg-[#0e1a2b] pb-24 pt-20 shadow-[0_-24px_60px_rgba(2,8,17,.35)]" id="conserto-de-celular">
          <div className="container-narrow">
            <p className="eyebrow mb-5">Conserto de celular em São Paulo</p>
            <h2 className="font-display max-w-[600px] text-[34px] font-bold leading-[1.05] tracking-[-.05em] text-[#eef8f4] sm:text-[44px]">Conserto de celular em São Paulo, com o técnico na sua porta.</h2>
            <div className="mt-7 max-w-[58ch] space-y-5 text-[16px] leading-7 text-[#9fb6b8]">
              <p>Quando a tela racha, a bateria não segura ou o conector para de encaixar, o conserto costuma virar um dia inteiro. O ArrumaFone encurta o caminho: você combina o horário e recebe o técnico onde estiver — casa, trabalho ou café.</p>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="font-semibold text-[#e4f1ed]">Serviços:</span> <Link href="/troca-de-tela" className="font-semibold text-[#62ddd1] hover:underline">Troca de tela</Link> <span>·</span> <Link href="/troca-de-bateria" className="font-semibold text-[#62ddd1] hover:underline">Troca de bateria</Link> <span>·</span> <Link href="/reparo-de-conector-usb" className="font-semibold text-[#62ddd1] hover:underline">Conector USB</Link></p>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="font-semibold text-[#e4f1ed]">Regiões:</span> <Link href="/conserto-de-celular-butanta" className="font-semibold text-[#62ddd1] hover:underline">Butantã</Link> <span>·</span> <Link href="/conserto-de-celular-morumbi" className="font-semibold text-[#62ddd1] hover:underline">Morumbi</Link> <span>·</span> <Link href="/conserto-de-celular-vila-sonia" className="font-semibold text-[#62ddd1] hover:underline">Vila Sônia</Link> <span>·</span> <Link href="/conserto-de-celular-raposo-tavares" className="font-semibold text-[#62ddd1] hover:underline">Raposo Tavares</Link> <span>·</span> <Link href="/conserto-de-celular-pinheiros" className="font-semibold text-[#62ddd1] hover:underline">Pinheiros</Link></p>
            </div>
          </div>
        </section>

        <section className="relative z-10 -mt-6 rounded-t-[28px] bg-[#101e2e] py-24 shadow-[0_-24px_60px_rgba(2,8,17,.35)]" id="duvidas">
          <div className="container-narrow grid gap-12 md:grid-cols-[.7fr_1.3fr]">
            <div><p className="eyebrow mb-5">Ainda com dúvida?</p><h2 className="font-display text-[37px] font-bold leading-[1.04] tracking-[-.05em] text-[#eff8f4] sm:text-[49px]">A resposta pode estar aqui.</h2><p className="mt-5 max-w-[300px] text-[16px] leading-6 text-[#8ea7aa]">Se não estiver, é só chamar no WhatsApp. A gente responde de verdade.</p><a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="whatsapp-cta mt-7 inline-flex items-center gap-2 rounded-full px-5 py-3 text-[16px] font-bold" data-testid="link-faq-whatsapp"><MessageCircle size={15} /> Falar pelo WhatsApp</a></div>
            <div className="divide-y divide-[#29414c] border-y border-[#29414c]">{faqs.map(([question, answer], index) => <div key={question} data-testid={`faq-item-${index}`}><button type="button" onClick={() => setOpenFaq(openFaq === index ? null : index)} className="flex w-full items-center justify-between gap-5 py-5 text-left" data-testid={`button-faq-${index}`}><span className="text-[16px] font-semibold text-[#d9e9e5]">{question}</span><ChevronDown size={17} className={`shrink-0 text-[#62ddd1] transition-transform ${openFaq === index ? 'rotate-180' : ''}`} /></button><p className={`accordion-copy -mt-2 max-w-[650px] pb-5 pr-8 text-[16px] leading-6 text-[#8ea7aa] ${openFaq === index ? '' : 'hidden'}`} data-testid={`faq-answer-${index}`}>{answer}</p></div>)}</div>
          </div>
        </section>

        <section className="seam-diagonal relative overflow-hidden bg-[#62cfc4] py-20 text-[#102432]">
          <div className="container-narrow relative z-10 flex flex-col items-start justify-between gap-8 md:flex-row md:items-center"><div><p className="font-display text-[13px] font-bold uppercase tracking-[.2em] text-[#14484a]">Seu próximo passo</p><h2 className="mt-3 max-w-[650px] font-display text-[38px] font-bold leading-[1.02] tracking-[-.05em] sm:text-[54px]">Seu celular merece <br />um cuidado melhor.</h2><ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[16px] font-semibold text-[#14484a]"><li className="flex items-center gap-2"><Check size={14} /> Orçamento antes de qualquer cobrança</li><li className="flex items-center gap-2"><Check size={14} /> Peças selecionadas</li><li className="flex items-center gap-2"><Check size={14} /> Garantia explicada no orçamento</li></ul></div><Link href="/avaliacao" className="shine-button cta-relevo flex shrink-0 items-center gap-3 rounded-full bg-[#102432] px-6 py-4 text-[16px] font-bold text-[#e4f5ef]" data-testid="link-bottom-assessment" data-cta>Fazer avaliação gratuita <ArrowRight size={17} /></Link></div>
          <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border-[34px] border-[#8ee7dc]/40" />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function SiteFooter() {
  return (
    <footer className="bg-[#091521] py-10">
      <div className="container-narrow flex flex-col gap-9 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link href="/" className="inline-flex" data-testid="link-footer-home"><BrandMark /></Link>
          <p className="mt-4 max-w-[270px] text-[16px] leading-5 text-[#718b91]">Conserto de celular em São Paulo, em domicílio, com transparência e cuidado.</p>
          <address className="mt-4 text-[16px] not-italic leading-5 text-[#718b91]">
            <span className="block">{ADDRESS}</span>
            <a href="tel:+5511976107921" className="mt-1 inline-block font-semibold text-[#8ba7aa] hover:text-[#62ddd1]" data-testid="link-footer-phone-text">Telefone: (11) 97610-7921</a>
            <a href="mailto:arrumafonepix@gmail.com" className="mt-1 inline-block font-semibold text-[#8ba7aa] hover:text-[#62ddd1]" data-testid="link-footer-email">E-mail: arrumafonepix@gmail.com</a>
          </address>
        </div>
        <nav aria-label="Navegação do rodapé" className="flex flex-col gap-2.5 text-[16px] font-semibold text-[#8ba7aa] sm:items-end">
          <a href="/#servicos" className="hover:text-[#62ddd1]">Serviços</a>
          <a href="/#conserto-de-celular" className="hover:text-[#62ddd1]">Conserto de celular em São Paulo</a>
          <a href="/#como-funciona" className="hover:text-[#62ddd1]">Como funciona</a>
          <a href="/#duvidas" className="hover:text-[#62ddd1]">Dúvidas frequentes</a>
          <Link href="/avaliacao" className="hover:text-[#62ddd1]">Avaliar meu aparelho</Link>
          <Link href="/avalie-no-google" className="hover:text-[#62ddd1]">Avaliar no Google</Link>
          <a href={GOOGLE_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="hover:text-[#62ddd1]">Perfil no Google Maps</a>
        </nav>
        <div className="flex flex-col items-start gap-4 sm:items-end">
          <div className="flex items-center gap-4">
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" aria-label="Falar com a ArrumaFone no WhatsApp" className="text-[#8ba7aa] hover:text-[#62ddd1]" data-testid="link-footer-whatsapp"><MessageCircle size={17} /></a>
            <a href="tel:+5511976107921" aria-label="Ligar para a ArrumaFone" className="text-[#8ba7aa] hover:text-[#62ddd1]" data-testid="link-footer-phone"><Phone size={17} /></a>
            <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" aria-label="Avaliar a ArrumaFone no Google" className="text-[#8ba7aa] hover:text-[#62ddd1]" data-testid="link-footer-review"><Star size={17} /></a>
          </div>
          <p className="text-[13px] text-[#748d93]">© <span suppressHydrationWarning>{new Date().getFullYear()}</span> ArrumaFone · São Paulo, SP</p>
        </div>
      </div>
    </footer>
  );
}

type AssessmentFields = { name: string; phone: string; email: string; model: string; problem: string; preference: string; notes: string };

function Assessment() {
  useEffect(() => { updateMeta('/avaliacao'); }, []);
  // Pré-preenchimento via link (agentes e CTAs): /avaliacao?modelo=...&problema=...&observacoes=...
  const [fields, setFields] = useState<AssessmentFields>(() => {
    const params = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search);
    return { name: '', phone: '', email: '', model: params?.get('modelo') ?? '', problem: params?.get('problema') ?? '', preference: 'Em casa', notes: params?.get('observacoes') ?? '' };
  });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const problems = ['Tela quebrada', 'Bateria ruim', 'Conector USB', 'Outro problema'];
  const setField = (key: keyof AssessmentFields, value: string) => setFields(current => ({ ...current, [key]: value }));
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!fields.name.trim() || !fields.phone.trim() || !fields.email.trim() || !fields.model.trim() || !fields.problem) {
      setError('Preencha nome, telefone, e-mail, modelo e problema para continuar.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) {
      setError('Informe um e-mail válido para continuar.');
      return;
    }
    if (!EVALUATION_API_URL) {
      setError('O envio por e-mail ainda não está configurado. Tente novamente mais tarde.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const response = await fetch(`${EVALUATION_API_URL}/evaluations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...fields,
          name: fields.name.trim(),
          phone: fields.phone.trim(),
          email: fields.email.trim(),
          model: fields.model.trim(),
          notes: fields.notes.trim(),
        }),
      });
      const data = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(data?.error || 'Não foi possível enviar a avaliação agora. Tente novamente.');
      }
      setSubmitted(true);
      track('generate_lead', { form: 'avaliacao', model: fields.model.trim() });
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Não foi possível enviar a avaliação agora. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className="site-shell noise min-h-[100dvh]">
      <header className="border-b border-white/[.07] bg-[#0e1a2b]/90">
        <div className="container-narrow flex h-[76px] items-center justify-between"><Link href="/" data-testid="link-assessment-logo"><BrandMark /></Link><Link href="/" className="flex items-center gap-2 text-[16px] font-semibold text-[#a5b9bc] hover:text-[#62ddd1]" data-testid="link-back-home"><ArrowRight size={15} className="rotate-180" /> Voltar para o início</Link></div>
      </header>
      <main className="grid-lines">
        <section className="container-narrow pb-20 pt-16 sm:pb-28 sm:pt-24">
           <div className="mx-auto max-w-[760px] text-center"><p className="eyebrow mb-6">Avaliação sem compromisso</p><h1 className="font-display text-[42px] font-bold leading-[.99] tracking-[-.06em] text-[#f0f8f5] sm:text-[64px]">Avaliação para conserto <br /><span className="text-[#62ddd1]">de celular em São Paulo.</span></h1><p className="mx-auto mt-6 max-w-[520px] text-[16px] leading-7 text-[#9fb8ba]">Conte os detalhes abaixo. A avaliação é rápida e todas as informações chegam por e-mail à nossa equipe.</p></div>
          <div className="mx-auto mt-14 max-w-[760px] rounded-[26px] border border-[#2a4550] bg-[#122336] p-5 shadow-[0_22px_65px_rgba(1,9,18,.25)] sm:p-9">
            {submitted ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center text-center"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#5edbd1] text-[#0e1a2b]"><Check size={30} /></span><h2 className="mt-7 font-display text-[30px] font-bold tracking-[-.04em] text-[#eff8f4]">Recebemos sua avaliação.</h2><p className="mt-3 max-w-[390px] text-[16px] leading-6 text-[#9fb8ba]">Avaliação enviada com sucesso! Entraremos em contato em breve.</p><button type="button" onClick={() => setSubmitted(false)} className="mt-8 text-[16px] font-semibold text-[#7fa0a1] hover:text-[#62ddd1]" data-testid="button-edit-assessment">Enviar outra avaliação</button></div>
            ) : (
              <form onSubmit={submit} noValidate data-testid="form-assessment">
                <div className="mb-8 flex items-center justify-between border-b border-[#29434d] pb-5"><div><p className="eyebrow !text-[13px]">Passo único</p><p className="mt-2 font-display text-[19px] font-bold text-[#e9f5f1]">Fale um pouco sobre o aparelho</p></div><span className="rounded-full bg-[#1b3e49] px-3 py-1.5 text-[13px] font-bold text-[#69ddd3]">1 / 1</span></div>
                {error && <div role="alert" className="mb-6 rounded-xl border border-[#b96b63]/50 bg-[#4b2529]/40 px-4 py-3 text-[16px] text-[#f2aaa0]" data-testid="status-form-error">{error}</div>}
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block"><span className="mb-2 block text-[16px] font-bold text-[#bfd4d2]">Seu nome *</span><input value={fields.name} onChange={event => setField('name', event.target.value)} placeholder="Como podemos chamar você?" autoComplete="name" className="form-input" data-testid="input-name" /></label>
                  <label className="block"><span className="mb-2 block text-[16px] font-bold text-[#bfd4d2]">Telefone / WhatsApp *</span><input value={fields.phone} onChange={event => setField('phone', event.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="(11) 99999-9999" className="form-input" data-testid="input-phone" /></label>
                </div>
                <label className="mt-5 block"><span className="mb-2 block text-[16px] font-bold text-[#bfd4d2]">Seu e-mail *</span><input value={fields.email} onChange={event => setField('email', event.target.value)} type="email" autoComplete="email" placeholder="voce@exemplo.com" className="form-input" data-testid="input-email" /></label>
                <label className="mt-5 block"><span className="mb-2 block text-[16px] font-bold text-[#bfd4d2]">Qual é o modelo do aparelho? *</span><input value={fields.model} onChange={event => setField('model', event.target.value)} placeholder="Ex.: iPhone 12, Galaxy S22..." className="form-input" data-testid="input-model" /></label>
                <fieldset className="mt-6"><legend className="mb-3 text-[16px] font-bold text-[#bfd4d2]">O que aconteceu? *</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{problems.map(problem => <button type="button" key={problem} onClick={() => setField('problem', problem)} className={`rounded-xl border px-3 py-3 text-left text-[16px] font-semibold transition-colors ${fields.problem === problem ? 'border-[#62ddd1] bg-[#1b4a50] text-[#76e4d9]' : 'border-[#2d4a53] bg-[#172c3d] text-[#9eb7ba] hover:border-[#548f91]'}`} data-testid={`button-problem-${problem.toLowerCase().replaceAll(' ', '-')}`}>{problem}</button>)}</div></fieldset>
                <fieldset className="mt-6"><legend className="mb-3 text-[16px] font-bold text-[#bfd4d2]">Como você prefere ser atendido?</legend><div className="grid gap-2 sm:grid-cols-2">{['Em casa', 'Combinar pelo WhatsApp'].map(preference => <button type="button" key={preference} onClick={() => setField('preference', preference)} className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-[16px] font-semibold transition-colors ${fields.preference === preference ? 'border-[#62ddd1] bg-[#1b4a50] text-[#76e4d9]' : 'border-[#2d4a53] bg-[#172c3d] text-[#9eb7ba] hover:border-[#548f91]'}`} data-testid={`button-preference-${preference === 'Em casa' ? 'home' : 'whatsapp'}`}><span className={`h-3 w-3 rounded-full border ${fields.preference === preference ? 'border-[4px] border-[#62ddd1]' : 'border-[#78979a]'}`} />{preference}</button>)}</div></fieldset>
                <label className="mt-6 block"><span className="mb-2 block text-[16px] font-bold text-[#bfd4d2]">Alguma observação?</span><textarea value={fields.notes} onChange={event => setField('notes', event.target.value)} placeholder="Quando começou, se o aparelho liga, detalhes importantes..." className="form-input min-h-[105px] resize-y" data-testid="input-notes" /></label>
                 <div className="mt-8 flex flex-col items-start justify-between gap-5 border-t border-[#29434d] pt-6 sm:flex-row sm:items-center"><p className="flex max-w-[330px] gap-2 text-[13px] leading-5 text-[#7f9b9e]"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#62ddd1]" /> Seus dados são usados apenas para responder sua solicitação.</p><button type="submit" disabled={isSubmitting} className="shine-button flex w-full items-center justify-center gap-2 rounded-full bg-[#62ddd1] px-6 py-4 text-[16px] font-bold text-[#0e1a2b] disabled:cursor-wait disabled:opacity-70 sm:w-auto" data-testid="button-submit-assessment">{isSubmitting ? 'Enviando...' : 'Enviar avaliação'} <ArrowRight size={16} /></button></div>
              </form>
            )}
          </div>
        </section>
      </main>
      <footer className="border-t border-[#223946] bg-[#091521] py-7"><div className="container-narrow flex flex-col justify-between gap-3 text-[13px] text-[#718b91] sm:flex-row"><span>ArrumaFone · Assistência em domicílio</span><span>{PHONE_LABEL} · São Paulo, SP</span></div></footer>
    </div>
  );
}

function ReviewInvite() {
  useEffect(() => {
    updateMeta('/avalie-no-google');
    const timer = window.setTimeout(() => {
      window.location.replace(GOOGLE_REVIEW_URL);
    }, 800);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="site-shell noise min-h-[100dvh]">
      <header className="border-b border-white/[.07] bg-[#0e1a2b]/90">
        <div className="container-narrow flex h-[76px] items-center justify-between"><Link href="/" data-testid="link-review-logo"><BrandMark /></Link><Link href="/" className="flex items-center gap-2 text-[16px] font-semibold text-[#a5b9bc] hover:text-[#62ddd1]" data-testid="link-review-back-home"><ArrowRight size={15} className="rotate-180" /> Voltar para o início</Link></div>
      </header>
      <main className="grid-lines">
        <section className="container-narrow pb-20 pt-16 sm:pb-28 sm:pt-24">
          <div className="mx-auto max-w-[640px] rounded-[26px] border border-[#2a4550] bg-[#122336] p-8 text-center shadow-[0_22px_65px_rgba(1,9,18,.25)] sm:p-11">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#5edbd1] text-[#0e1a2b]"><Star size={30} fill="currentColor" /></span>
            <h1 className="mt-7 font-display text-[30px] font-bold leading-[1.05] tracking-[-.04em] text-[#eff8f4] sm:text-[40px]">Obrigado por confiar <br /><span className="text-[#62ddd1]">na ArrumaFone.</span></h1>
            <p className="mx-auto mt-5 max-w-[430px] text-[16px] leading-6 text-[#9fb8ba]">Estamos abrindo o formulário de avaliação do Google. Se não abrir automaticamente, use o botão abaixo — leva menos de um minuto e ajuda quem está escolhendo uma assistência.</p>
            <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" className="shine-button mt-8 inline-flex items-center gap-2 rounded-full bg-[#62ddd1] px-7 py-4 text-[16px] font-bold text-[#0e1a2b]" data-testid="link-google-review">Abrir avaliação no Google <ArrowRight size={17} /></a>
            <p className="mt-6 text-[13px] leading-5 text-[#7f9b9e]">Sua avaliação fica no perfil da ArrumaFone no Google Maps, visível para todos.</p>
          </div>
        </section>
      </main>
      <footer className="border-t border-[#223946] bg-[#091521] py-7"><div className="container-narrow flex flex-col justify-between gap-3 text-[13px] text-[#718b91] sm:flex-row"><span>ArrumaFone · Assistência em domicílio</span><span>{PHONE_LABEL} · São Paulo, SP</span></div></footer>
    </div>
  );
}

function Router() {
  const [location] = useLocation();
  useEffect(() => { updateMeta(location); }, [location]);
  return <>
    <RoutedErrorBoundary><Switch><Route path="/" component={Home} /><Route path="/avaliacao" component={Assessment} />{serviceDetails.map(detail => <Route key={detail.slug} path={`/${detail.slug}`}><ServicePage detail={detail} /></Route>)}{neighborhoods.map(neighborhood => <Route key={neighborhood.slug} path={`/${neighborhood.slug}`}><NeighborhoodPage neighborhood={neighborhood} /></Route>)}<Route path="/avalie-no-google" component={ReviewInvite} /><Route component={NotFound} /></Switch></RoutedErrorBoundary>
    {location !== '/avaliacao' && location !== '/avalie-no-google' && <WhatsAppFloatingButton />}
  </>;
}

function WhatsAppFloatingButton() {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="whatsapp-cta whatsapp-floating inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-[16px] font-bold"
      aria-label={`Falar com a ArrumaFone pelo WhatsApp no número ${PHONE_LABEL}`}
      data-testid="link-floating-whatsapp"
    >
      <MessageCircle size={18} />
      <span>Falar pelo WhatsApp</span>
    </a>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App({ ssrPath }: { ssrPath?: string }) {
  // Mapa da assistência (Leaflet + tiles OpenStreetMap). CSS/JS servidos do
  // próprio site ('self') para não bater na Content Security Policy.
  useEffect(() => {
    if (typeof window === 'undefined' || document.getElementById('mapa-leaflet-css')) return;
    const link = document.createElement('link');
    link.id = 'mapa-leaflet-css';
    link.rel = 'stylesheet';
    link.href = '/mapa/leaflet.css';
    document.head.appendChild(link);

    const script = document.createElement('script');
    script.id = 'mapa-leaflet-js';
    script.src = '/mapa/leaflet.js';
    script.async = true;
    script.onload = () => {
      const el = document.getElementById('mapa');
      if (!el) return;
      const L = (window as any).L;
      const meuIcone = L.divIcon({
        className: 'meu-marcador',
        html: '<div style="width:22px;height:22px;background:#15803d;border-radius:50%;border:2.5px solid #ffffff;box-shadow:0 2px 4px rgba(0,0,0,0.3);"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      const mapa = L.map('mapa', { scrollWheelZoom: false }).setView(MAP_CENTER, 16);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(mapa);
      L.marker(MAP_CENTER, { icon: meuIcone }).addTo(mapa).bindPopup('ArrumaFone — conserto de celular em domicílio');
      mapa.invalidateSize();
    };
    document.head.appendChild(script);
  }, []);

  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')} ssrPath={ssrPath}><Router /></WouterRouter></TooltipProvider></QueryClientProvider>;
}

export default App;