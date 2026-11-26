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
const MAP_EMBED_URL = `https://maps.google.com/maps?q=${ADDRESS_QUERY}&output=embed`;
const MAP_DIRECTIONS_URL = `https://www.google.com/maps/search/?api=1&query=${ADDRESS_QUERY}`;
const EVALUATION_API_URL = (
  import.meta.env.VITE_EVALUATION_API_URL || '/api'
).replace(/\/$/, '');

const GOOGLE_PLACE_ID = 'ChIJX7J6abtXzpQRYMFx5xrklP4';
const GOOGLE_PROFILE_URL = `https://www.google.com/maps/place/?q=place_id:${GOOGLE_PLACE_ID}`;
const GOOGLE_REVIEW_URL = `https://search.google.com/local/writereview?placeid=${GOOGLE_PLACE_ID}`;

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
          <a href="#servicos" className="text-[13px] font-semibold text-[#a1b3bc] transition-colors hover:text-[#70e0d2]" data-testid="link-services">Serviços</a>
          <a href="#como-funciona" className="text-[13px] font-semibold text-[#a1b3bc] transition-colors hover:text-[#70e0d2]" data-testid="link-how-it-works">Como funciona</a>
          <a href="#depoimentos" className="text-[13px] font-semibold text-[#a1b3bc] transition-colors hover:text-[#70e0d2]" data-testid="link-reviews">Avaliações</a>
          <a href="#duvidas" className="text-[13px] font-semibold text-[#a1b3bc] transition-colors hover:text-[#70e0d2]" data-testid="link-faq">Dúvidas</a>
        </nav>
        <div className="hidden items-center gap-4 md:flex">
          <a href={`tel:+5511976107921`} className="flex items-center gap-2 text-[13px] font-semibold text-[#a1b3bc] hover:text-[#f1f8f6]" data-testid="link-phone-header">
            <Phone size={15} /> {PHONE_LABEL}
          </a>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="whatsapp-cta shine-button flex items-center gap-2 rounded-full px-5 py-3 text-[12px] font-bold" data-testid="link-whatsapp-header">
            <MessageCircle size={15} /> Falar pelo WhatsApp
          </a>
        </div>
        <a href={`tel:+5511976107921`} className="flex h-11 w-11 items-center justify-center rounded-full border border-[#2d4a53] text-[#62ddd1] md:hidden" aria-label="Ligar para a ArrumaFone" data-testid="link-mobile-call"><Phone size={19} /></a>
        <button type="button" onClick={() => setMenuOpen(!menuOpen)} className="rounded-lg p-3 text-[#d8ebe8] md:hidden" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} data-testid="button-mobile-menu">
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {menuOpen && (
        <nav className="border-t border-white/[.07] bg-[#111f31] px-5 py-5 md:hidden" aria-label="Menu mobile">
          <div className="container-narrow flex flex-col gap-5">
            <a href="#servicos" onClick={() => setMenuOpen(false)} className="text-sm font-semibold text-[#b4c7cc]" data-testid="mobile-link-services">Serviços</a>
            <a href="#como-funciona" onClick={() => setMenuOpen(false)} className="text-sm font-semibold text-[#b4c7cc]" data-testid="mobile-link-how">Como funciona</a>
            <a href="#depoimentos" onClick={() => setMenuOpen(false)} className="text-sm font-semibold text-[#b4c7cc]" data-testid="mobile-link-reviews">Avaliações</a>
            <a href="#duvidas" onClick={() => setMenuOpen(false)} className="text-sm font-semibold text-[#b4c7cc]" data-testid="mobile-link-faq">Dúvidas</a>
            <a href={`tel:+5511976107921`} className="flex w-fit items-center gap-2 rounded-full border border-[#2d4a53] px-5 py-3 text-sm font-bold text-[#62ddd1]" data-testid="mobile-link-phone"><Phone size={15} /> Ligar: {PHONE_LABEL}</a>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="whatsapp-cta flex w-fit items-center gap-2 rounded-full px-5 py-3 text-sm font-bold" data-testid="mobile-link-whatsapp">Falar pelo WhatsApp <ArrowRight size={15} /></a>
          </div>
        </nav>
      )}
    </header>
  );
}

function PhoneIllustration() {
  return (
    <div className="relative mx-auto h-[410px] w-[350px] sm:h-[470px] sm:w-[420px]" aria-label="Ilustração de um celular sendo cuidado por um técnico">
      <div className="absolute left-1/2 top-1/2 h-[310px] w-[310px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#5edbd1]/20 bg-[#183245] shadow-[0_0_0_20px_rgba(84,216,204,.025),0_0_70px_rgba(84,216,204,.11)] sm:h-[370px] sm:w-[370px]" />
      <div className="orbit absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#60c9c1]/25 sm:h-[420px] sm:w-[420px]">
        <span className="absolute -right-1 top-1/2 h-3 w-3 rounded-full bg-[#f5bc72] shadow-[0_0_0_7px_rgba(245,188,114,.1)]" />
        <span className="absolute -left-1 top-1/4 h-2 w-2 rounded-full bg-[#5edbd1]" />
      </div>
      <div className="phone-float device-shadow absolute left-1/2 top-1/2 h-[278px] w-[143px] -translate-x-1/2 -translate-y-1/2 rotate-[4deg] rounded-[29px] border-[5px] border-[#7e969b] bg-[#081522] p-[6px]">
        <div className="relative h-full overflow-hidden rounded-[20px] bg-[linear-gradient(155deg,#234d58,#0c2635_60%,#15202e)]">
          <div className="absolute left-1/2 top-2 h-5 w-14 -translate-x-1/2 rounded-full bg-[#07121e]" />
          <div className="absolute inset-x-5 top-[72px] h-20 rounded-2xl border border-[#73d9ce]/20 bg-[#74d9cf]/10">
            <div className="absolute left-4 top-4 h-6 w-6 rounded-full border border-[#74d9cf]/60" />
            <div className="absolute bottom-4 left-4 h-1.5 w-20 rounded-full bg-[#83e2d8]/60" />
            <div className="absolute bottom-2 left-4 h-1 w-11 rounded-full bg-[#83e2d8]/30" />
          </div>
          <div className="absolute bottom-7 left-5 right-5 flex justify-between">
            <span className="h-8 w-8 rounded-xl bg-[#f5bc72]/90" />
            <span className="h-8 w-8 rounded-xl border border-[#78d9d1]/50" />
            <span className="h-8 w-8 rounded-xl bg-[#78d9d1]/50" />
          </div>
        </div>
      </div>
      <div className="absolute left-1 top-[92px] flex items-center gap-2 rounded-xl border border-[#77e0d3]/20 bg-[#19394a]/90 px-3 py-2 shadow-xl backdrop-blur">
        <ShieldCheck size={16} className="text-[#72e1d5]" />
        <span className="text-[10px] font-bold text-[#d3ebe7]">Cuidado de verdade</span>
      </div>
      <div className="absolute bottom-[52px] right-0 flex items-center gap-2 rounded-xl border border-[#f5bc72]/20 bg-[#263344]/95 px-3 py-2 shadow-xl backdrop-blur">
        <Clock3 size={15} className="text-[#f5bc72]" />
        <span className="text-[10px] font-bold text-[#d3ebe7]">No seu tempo</span>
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
  { src: '/fotos/bancada-de-trabalho.jpg', width: 1045, height: 624, alt: 'Bancada de trabalho da ArrumaFone com mat antiestático, multímetro, fonte e dois celulares em reparo', caption: 'A bancada completa vai até você: mat antiestático, multímetro e ferramenta profissional.' },
  { src: '/fotos/aparelho-aberto.jpg', width: 1280, height: 720, alt: 'Celular Motorola aberto sobre o mat azul da bancada, com tampa traseira e componentes à mostra durante o reparo', caption: 'Aparelho aberto para reparo — você acompanha cada etapa.' },
  { src: '/fotos/letreiro-arrumafone.jpg', width: 1280, height: 963, alt: 'Letreiro iluminado da ArrumaFone com desenho de celular e as palavras Conserto Celular', caption: 'ArrumaFone: conserto de celular em São Paulo.' },
  { src: '/fotos/teste-antes-de-entregar.jpg', width: 813, height: 1080, alt: 'Técnico segurando celular ligando com o logotipo Powered by Android sobre a bancada, em teste final', caption: 'Nada é entregue sem teste: o aparelho liga e passa por tudo antes de voltar para você.' },
];

function ServiceCard({ service, index }: { service: typeof services[number]; index: number }) {
  const Icon = service.icon;
  return (
    <article className="group relative overflow-hidden rounded-[22px] border border-[#2a4650] bg-[#132638] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#58d8cd]/60 hover:bg-[#173143]" data-testid={`card-service-${index}`}>
      <div className="mb-10 flex items-start justify-between">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1d4550] text-[#6be1d5] transition-transform group-hover:rotate-[-6deg]"><Icon size={22} /></span>
        <span className="rounded-full border border-[#35535a] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[.12em] text-[#8faeb0]">{service.tag}</span>
      </div>
      <h3 className="font-display text-[22px] font-bold tracking-[-.03em] text-[#eff8f4]">{service.title}</h3>
      <p className="mt-3 max-w-[270px] text-[14px] leading-6 text-[#9eb7ba]">{service.copy}</p>
      <Link href={`/${service.slug}`} className="mt-8 flex w-fit items-center gap-2 py-2 text-[12px] font-bold text-[#66dcd1]" data-testid={`link-service-details-${index}`}>Ver detalhes <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" /></Link>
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
      { q: 'Quanto tempo leva a troca de tela?', a: 'Na maioria dos casos, o serviço é feito no mesmo dia, no local. A previsão exata vem com o orçamento, antes de começarmos.' },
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
  return (
    <div className="site-shell noise min-h-[100dvh]">
      <SiteHeader />
      <main className="grid-lines">
        <section className="container-narrow pb-14 pt-14 sm:pb-16 sm:pt-20">
          <p className="eyebrow mb-5">Serviço</p>
          <h1 className="font-display max-w-[720px] text-[36px] font-bold leading-[1.03] tracking-[-.05em] text-[#eff8f4] sm:text-[52px]">{detail.title}</h1>
          <p className="mt-6 max-w-[580px] text-[15px] leading-7 text-[#9fb8ba]">{detail.hero}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="whatsapp-cta shine-button flex items-center gap-2 rounded-full px-5 py-3.5 text-[13px] font-bold" data-testid="link-service-whatsapp"><MessageCircle size={16} /> Orçamento pelo WhatsApp</a>
            <Link href="/avaliacao" className="shine-button flex items-center gap-2 rounded-full bg-[#62ddd1] px-5 py-3.5 text-[13px] font-bold text-[#0e1a2b]" data-testid="link-service-assessment">Fazer avaliação rápida <ArrowRight size={15} /></Link>
            <a href={`tel:+5511976107921`} className="flex items-center gap-2 rounded-full border border-[#2d4a53] px-5 py-3.5 text-[13px] font-bold text-[#bfd4d2] hover:border-[#548f91]" data-testid="link-service-phone"><Phone size={15} /> {PHONE_LABEL}</a>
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
                <li key={sign} className="flex items-start gap-3 rounded-[16px] border border-[#2a4650] bg-[#101e2e] px-4 py-4 text-[13px] leading-6 text-[#c2d6d4]">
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
                  <span className="font-display text-[13px] font-bold text-[#62ddd1]">0{index + 1}</span>
                  <h3 className="mt-3 font-display text-[18px] font-bold tracking-[-.02em] text-[#eff8f4]">{step.title}</h3>
                  <p className="mt-2 text-[13px] leading-6 text-[#9eb7ba]">{step.copy}</p>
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
              <p className={`${detail.priceFrom ? 'mt-4' : ''} text-[15px] leading-7 text-[#9fb8ba]`}>{detail.price}</p>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="whatsapp-cta mt-6 inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-[13px] font-bold" data-testid="link-service-price-whatsapp"><MessageCircle size={16} /> Pedir orçamento grátis</a>
            </div>
          </div>
        </section>

        <section className="bg-[#0e1a2b] py-16" aria-label="Perguntas frequentes">
          <div className="container-narrow grid gap-8 md:grid-cols-[.9fr_1.1fr]">
            <div>
              <p className="eyebrow mb-5">Dúvidas</p>
              <h2 className="font-display text-[28px] font-bold leading-[1.08] tracking-[-.04em] text-[#eff8f4] sm:text-[36px]">Perguntas frequentes</h2>
              <p className="mt-4 max-w-[280px] text-[13px] leading-6 text-[#8ea7aa]">Não achou a sua? Chame no WhatsApp — a gente responde de verdade.</p>
            </div>
            <div className="space-y-3">
              {detail.faq.map(item => (
                <details key={item.q} className="group rounded-[16px] border border-[#2a4650] bg-[#132638] px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-bold text-[#e4f1ed] [&::-webkit-details-marker]:hidden">{item.q}<ChevronDown size={16} className="shrink-0 text-[#62ddd1] transition-transform group-open:rotate-180" /></summary>
                  <p className="mt-3 text-[13px] leading-6 text-[#9eb7ba]">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-[#62cfc4] py-14 text-[#102432]">
          <div className="container-narrow relative z-10 flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
            <div>
              <p className="font-display text-[11px] font-bold uppercase tracking-[.2em] text-[#246c6d]">Pronto para resolver</p>
              <h2 className="mt-3 max-w-[560px] font-display text-[30px] font-bold leading-[1.04] tracking-[-.05em] sm:text-[42px]">{detail.title.replace(' em São Paulo', '')}, sem sair de casa.</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/avaliacao" className="shine-button flex items-center gap-2 rounded-full bg-[#102432] px-6 py-4 text-[13px] font-bold text-[#e4f5ef]" data-testid="link-service-bottom-assessment">Fazer avaliação gratuita <ArrowRight size={16} /></Link>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full border border-[#102432]/30 px-6 py-4 text-[13px] font-bold text-[#102432]" data-testid="link-service-bottom-whatsapp"><MessageCircle size={16} /> WhatsApp</a>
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
      { q: 'Quanto tempo leva o reparo?', a: 'Depende do modelo e do defeito; a previsão vem no orçamento, antes de começar. Na maioria dos casos, no mesmo dia.' },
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
  return (
    <div className="site-shell noise min-h-[100dvh]">
      <SiteHeader />
      <main className="grid-lines">
        <section className="container-narrow pb-10 pt-14 sm:pt-20">
          <p className="eyebrow mb-5">Onde atendemos</p>
          <h1 className="font-display max-w-[720px] text-[36px] font-bold leading-[1.03] tracking-[-.05em] text-[#eff8f4] sm:text-[52px]">{neighborhood.h1}</h1>
          {neighborhood.intro.map(paragraph => (
            <p key={paragraph.slice(0, 30)} className="mt-5 max-w-[620px] text-[15px] leading-7 text-[#9fb8ba]">{paragraph}</p>
          ))}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="whatsapp-cta shine-button flex items-center gap-2 rounded-full px-5 py-3.5 text-[13px] font-bold" data-testid="link-neighborhood-whatsapp"><MessageCircle size={16} /> Orçamento pelo WhatsApp</a>
            <Link href="/avaliacao" className="shine-button flex items-center gap-2 rounded-full bg-[#62ddd1] px-5 py-3.5 text-[13px] font-bold text-[#0e1a2b]" data-testid="link-neighborhood-assessment">Fazer avaliação rápida <ArrowRight size={15} /></Link>
            <a href={`tel:+5511976107921`} className="flex items-center gap-2 rounded-full border border-[#2d4a53] px-5 py-3.5 text-[13px] font-bold text-[#bfd4d2] hover:border-[#548f91]" data-testid="link-neighborhood-phone"><Phone size={15} /> {PHONE_LABEL}</a>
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
                  <p className="mt-2 text-[13px] leading-6 text-[#9eb7ba]">{spot.copy}</p>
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
                  <span><span className="block text-[14px] font-bold text-[#e4f1ed]">{service.title}</span><span className="mt-1 block text-[12px] text-[#8ea7aa]">{service.copy}</span></span>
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
              <p className="mt-4 max-w-[280px] text-[13px] leading-6 text-[#8ea7aa]">Não achou a sua? Chame no WhatsApp — a gente responde de verdade.</p>
            </div>
            <div className="space-y-3">
              {neighborhood.faq.map(item => (
                <details key={item.q} className="group rounded-[16px] border border-[#2a4650] bg-[#132638] px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-1 text-[14px] font-bold text-[#e4f1ed] [&::-webkit-details-marker]:hidden">{item.q}<ChevronDown size={16} className="shrink-0 text-[#62ddd1] transition-transform group-open:rotate-180" /></summary>
                  <p className="mt-3 text-[13px] leading-6 text-[#9eb7ba]">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-[#62cfc4] py-14 text-[#102432]">
          <div className="container-narrow relative z-10 flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
            <div>
              <p className="font-display text-[11px] font-bold uppercase tracking-[.2em] text-[#246c6d]">No {neighborhood.name} e região</p>
              <h2 className="mt-3 max-w-[560px] font-display text-[30px] font-bold leading-[1.04] tracking-[-.05em] sm:text-[42px]">Celular resolvido sem sair de casa.</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/avaliacao" className="shine-button flex items-center gap-2 rounded-full bg-[#102432] px-6 py-4 text-[13px] font-bold text-[#e4f5ef]" data-testid="link-neighborhood-bottom-assessment">Fazer avaliação gratuita <ArrowRight size={16} /></Link>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full border border-[#102432]/30 px-6 py-4 text-[13px] font-bold text-[#102432]" data-testid="link-neighborhood-bottom-whatsapp"><MessageCircle size={16} /> WhatsApp</a>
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
    ['Quanto tempo leva o reparo?', 'O tempo depende do modelo e do serviço. Na avaliação, informamos a previsão antes de começar — sem surpresa no meio do caminho.'],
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
          <div className="container-narrow grid min-h-[650px] items-center gap-8 pb-16 pt-14 md:grid-cols-[1.05fr_.95fr] md:pb-20 md:pt-20">
            <div className="reveal relative z-10">
              <div className="eyebrow mb-6 flex items-center gap-3"><span className="h-px w-8 bg-[#5edbd1]" /> Assistência que vai até você</div>
              <h1 className="font-display max-w-[650px] text-[45px] font-bold leading-[.98] tracking-[-.065em] text-[#f0f8f5] sm:text-[62px] lg:text-[76px]">Conserto de celular <br /><span className="text-[#62ddd1]">em São Paulo.</span></h1>
              <p className="mt-7 max-w-[475px] text-[17px] leading-7 text-[#a9bec1]">Troca de tela, bateria e conector USB com atendimento em domicílio. Um técnico de confiança resolve com cuidado, no endereço combinado.</p>
              <div className="mt-9 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <Link href="/avaliacao" className="shine-button flex items-center gap-3 rounded-full bg-[#62ddd1] px-6 py-4 text-[13px] font-bold text-[#0e1a2b]" data-testid="link-start-assessment">Avaliar meu aparelho <ArrowRight size={17} /></Link>
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="whatsapp-cta shine-button flex items-center gap-2 rounded-full px-5 py-3 text-[13px] font-bold" data-testid="link-hero-whatsapp"><MessageCircle size={16} /> Falar pelo WhatsApp</a>
              </div>
              <div className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-3 text-[11px] font-semibold text-[#789599]">
                <span className="flex items-center gap-2"><Check size={14} className="text-[#62ddd1]" /> Orçamento antes do reparo</span>
                <span className="flex items-center gap-2"><Check size={14} className="text-[#62ddd1]" /> Atendimento com hora marcada</span>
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
              <p className="max-w-[260px] text-[13px] leading-5 text-[#8ea7aa]">Diagnóstico claro, peça adequada e um cuidado que você percebe no primeiro contato.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">{services.map((service, index) => <ServiceCard key={service.title} service={service} index={index} />)}</div>
          </div>
        </section>

        <section className="border-y border-[#263b47] bg-[#132638] py-7">
          <div className="container-narrow grid gap-6 sm:grid-cols-3">
            <div className="flex items-center gap-4"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1c4652] text-[#62ddd1]"><House size={19} /></span><div><p className="text-[12px] font-bold text-[#e1f0ed]">Atendimento em domicílio</p><p className="mt-1 text-[11px] text-[#8eaaad]">São Paulo e região</p></div></div>
            <div className="flex items-center gap-4"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1c4652] text-[#62ddd1]"><ShieldCheck size={19} /></span><div><p className="text-[12px] font-bold text-[#e1f0ed]">Transparência do começo ao fim</p><p className="mt-1 text-[11px] text-[#8eaaad]">Você aprova antes de reparar</p></div></div>
            <div className="flex items-center gap-4"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#3f3c33] text-[#f5bc72]"><Clock3 size={19} /></span><div><p className="text-[12px] font-bold text-[#e1f0ed]">Agilidade de verdade</p><p className="mt-1 text-[11px] text-[#8eaaad]">Horários que cabem na sua rotina</p></div></div>
          </div>
        </section>

        <section className="bg-[#101e2e] py-24" id="como-funciona">
          <div className="container-narrow">
            <div className="grid gap-14 md:grid-cols-[.8fr_1.2fr]">
              <div><p className="eyebrow mb-5">Como funciona</p><h2 className="font-display text-[38px] font-bold leading-[1.03] tracking-[-.05em] text-[#eff8f4] sm:text-[51px]">Você chama. <br /><span className="text-[#62ddd1]">A gente cuida.</span></h2><p className="mt-6 max-w-[340px] text-[15px] leading-7 text-[#91aaad]">Um processo simples para você não perder tempo, nem ficar com dúvidas.</p><Link href="/avaliacao" className="mt-8 inline-flex items-center gap-2 py-2 text-[13px] font-bold text-[#62ddd1]" data-testid="link-how-assessment">Começar avaliação <ArrowRight size={15} /></Link></div>
              <div className="relative">
                <div className="absolute bottom-10 left-[21px] top-10 w-px bg-gradient-to-b from-[#5edbd1] via-[#5edbd1]/30 to-transparent" />
                {[['01', 'Conte o que aconteceu', 'Preencha uma avaliação rápida com o modelo e o problema do aparelho.'], ['02', 'A gente combina o melhor horário', 'Conversamos pelo WhatsApp, confirmamos a região e explicamos as opções.'], ['03', 'Seu celular volta a funcionar', 'O técnico vai até você com as ferramentas e o cuidado necessários.']].map(([number, title, copy]) => (
                  <div key={number} className="relative mb-9 flex gap-7 last:mb-0" data-testid={`step-${number}`}>
                    <span className="relative z-10 flex h-[43px] w-[43px] shrink-0 items-center justify-center rounded-full border border-[#5edbd1]/50 bg-[#122638] font-display text-[12px] font-bold text-[#62ddd1]">{number}</span>
                    <div className="pt-1"><h3 className="font-display text-[20px] font-bold tracking-[-.03em] text-[#edf8f4]">{title}</h3><p className="mt-2 max-w-[360px] text-[14px] leading-6 text-[#8ea7aa]">{copy}</p></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#d4e7df] py-16 text-[#132536]" aria-label="Área de atendimento">
          <div className="w-full grid gap-10 md:grid-cols-[1fr_1fr] px-6 sm:px-12 lg:px-24 items-center">
            <div className="overflow-hidden rounded-[24px] border border-[#a9cbc3] bg-[#bddbd2] w-full max-w-[600px]" data-testid="map-area">
              <iframe
                src={MAP_EMBED_URL}
                title={`Mapa da localização: ${ADDRESS}`}
                className="h-[300px] w-full border-0 sm:h-[360px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
              <a href={MAP_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="block bg-[#e3f0e9] px-4 py-3 text-center text-[12px] font-bold text-[#255355] hover:bg-white" data-testid="link-google-maps">
                <MapPin size={15} className="mr-2 inline text-[#178e86]" />Abrir endereço no Google Maps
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
                  <a href={`tel:+5511976107921`} className="text-[#178e86] font-semibold hover:underline">{PHONE_LABEL}</a>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-full bg-[#a9cbc3] text-[#132536]"><MessageCircle size={18} /></div>
                <div>
                  <p className="font-bold text-[#132536]">WhatsApp</p>
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="text-[#178e86] font-semibold hover:underline">Falar pelo WhatsApp</a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-[#22394a] bg-[#0e1a2b] py-20" id="trabalhos" aria-label="Trabalhos reais">
          <div className="container-narrow">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div><p className="eyebrow mb-4">Nossa bancada</p><h2 className="font-display text-[32px] font-bold leading-[1.05] tracking-[-.05em] text-[#eff8f4] sm:text-[42px]">Trabalhos de verdade, <br /><span className="text-[#62ddd1]">sem foto de banco de imagens.</span></h2></div>
              <a href={GOOGLE_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 py-2 text-[12px] font-bold text-[#66dcd1] hover:underline" data-testid="link-more-photos">Ver mais fotos no perfil do Google <ArrowRight size={14} /></a>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-4">
              {jobPhotos.map(photo => (
                <figure key={photo.src} className="overflow-hidden rounded-[18px] border border-[#263f4b] bg-[#142536]" data-testid={`photo-${photo.src.split('/').pop()?.replace('.jpg', '')}`}>
                  <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" className="h-[190px] w-full object-cover sm:h-[240px]" />
                  <figcaption className="px-4 py-3 text-[11px] leading-5 text-[#8ea7aa]">{photo.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#0e1a2b] py-24" id="depoimentos">
          <div className="container-narrow">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="eyebrow mb-4">Quem já chamou</p><h2 className="font-display text-[37px] font-bold tracking-[-.05em] text-[#eff8f4] sm:text-[49px]">Cuidado que dá <br /><span className="text-[#62ddd1]">para recomendar.</span></h2></div><a href={GOOGLE_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[#f5bc72] hover:underline" data-testid="link-google-rating"><Star size={17} fill="currentColor" /><span className="font-display text-[19px] font-bold">5,0</span><span className="text-[12px] text-[#91aaad]">no Google · 1 avaliação · Ver perfil</span></a></div>
            <article className="mt-12 rounded-[22px] border border-[#58d8cd]/35 bg-[#12303c] p-7" data-testid="review-google">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#28515a] font-display text-[13px] font-bold text-[#73dfd4]">TO</span>
                  <div>
                    <p className="text-[13px] font-bold text-[#e4f1ed]">Tamir Oliveira</p>
                    <p className="text-[11px] text-[#7e9b9e]">Avaliação no Google · há 1 semana</p>
                  </div>
                </div>
                <div className="flex gap-1 text-[#f5bc72]">{[1, 2, 3, 4, 5].map(star => <Star key={star} size={14} fill="currentColor" />)}</div>
              </div>
              <p className="mt-5 text-[15px] leading-7 text-[#d1e1de]">“Meu fone caiu na água, estava em viagem e tinha poucas horas para resolver o problema. O Daniel me atendeu prontamente, cedinho na manhã de uma segunda-feira. Ele é um excelente profissional!! Gratidão, Daniel. Tudo de bom a você.”</p>
              <p className="mt-4 rounded-xl border border-[#28434b] bg-[#0e2231] px-4 py-3 text-[12px] leading-5 text-[#9fb8ba]"><span className="font-bold text-[#73dfd4]">Resposta da ArrumaFone:</span> “Eu que agradeço Tamir. Ótima viagem pra você!”</p>
              <a href={GOOGLE_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 py-2 text-[12px] font-bold text-[#66dcd1] hover:underline" data-testid="link-review-google">Ver no Google <ArrowRight size={13} /></a>
            </article>
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {[['“Meu celular não carregava direito há semanas. Resolveram no mesmo dia e ainda me orientaram sobre os cuidados.”', 'Rafael M.', 'Mooca'], ['“O atendimento em casa fez toda diferença. Orçamento claro e o técnico foi muito cuidadoso com o aparelho.”', 'Camila R.', 'Pinheiros']].map(([quote, name, place], index) => <article key={name} className="rounded-[20px] border border-[#263f4b] bg-[#142536] p-6" data-testid={`review-${index}`}><div className="mb-7 flex gap-1 text-[#f5bc72]">{[1, 2, 3, 4, 5].map(star => <Star key={star} size={13} fill="currentColor" />)}</div><p className="min-h-[105px] text-[14px] leading-6 text-[#d1e1de]">{quote}</p><div className="mt-7 flex items-center gap-3 border-t border-[#28434b] pt-5"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#28515a] font-display text-[11px] font-bold text-[#73dfd4]">{name.split(' ').map(part => part[0]).join('')}</span><div><p className="text-[12px] font-bold text-[#e4f1ed]">{name}</p><p className="text-[11px] text-[#7e9b9e]">{place}, São Paulo</p></div></div></article>)}
            </div>
            <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-[20px] border border-[#2a4650] bg-[#132638] p-6 sm:flex-row sm:items-center">
              <div><p className="font-display text-[18px] font-bold text-[#eff8f4]">Já foi atendido pela ArrumaFone?</p><p className="mt-1 text-[13px] leading-6 text-[#91aaad]">Sua avaliação ajuda quem está decidindo quem chamar. Leva menos de um minuto.</p></div>
              <Link href="/avalie-no-google" className="shine-button flex shrink-0 items-center gap-2 rounded-full bg-[#62ddd1] px-5 py-3 text-[12px] font-bold text-[#0e1a2b]" data-testid="link-review-cta">Avaliar no Google <Star size={14} fill="currentColor" /></Link>
            </div>
          </div>
        </section>

        <section className="border-t border-[#22394a] bg-[#0e1a2b] pb-24 pt-20" id="conserto-de-celular">
          <div className="container-narrow">
            <div className="grid gap-12 md:grid-cols-[1.15fr_.85fr] md:gap-16">
              <div>
                <p className="eyebrow mb-5">Conserto de celular em São Paulo</p>
                <h2 className="font-display max-w-[600px] text-[34px] font-bold leading-[1.05] tracking-[-.05em] text-[#eef8f4] sm:text-[44px]">Conserto de celular em São Paulo, com o técnico na sua porta.</h2>
                <div className="mt-7 space-y-5 text-[15px] leading-7 text-[#9fb6b8]">
                  <p>Quando a tela racha, a bateria não segura a carga ou o conector USB para de encaixar, o conserto de celular em São Paulo costuma virar um dia inteiro: deslocamento, fila na assistência e prazo que ninguém confirma. O ArrumaFone encurta esse caminho. Você chama no WhatsApp, combina o horário e recebe o técnico no endereço que escolher — casa, trabalho ou o café da esquina.</p>
                  <p>O conserto de celular em domicílio segue o mesmo padrão técnico de uma bancada: o aparelho é aberto com ferramenta adequada, a peça é conferida na sua frente e o teste é feito antes de fechar. A diferença é que você acompanha cada etapa, sem deixar o celular numa fila de terceiros por dias.</p>
                  <h3 className="font-display pt-2 text-[20px] font-bold tracking-[-.03em] text-[#edf8f4]">Quais defeitos mais chegam para conserto</h3>
                  <p>Os pedidos se repetem: <Link href="/troca-de-tela" className="font-semibold text-[#62ddd1] hover:underline">troca de tela</Link> depois de queda, <Link href="/troca-de-bateria" className="font-semibold text-[#62ddd1] hover:underline">troca de bateria</Link> quando o aparelho desliga em 30% ou incha, e reparo do conector de carga quando o cabo só carrega em certa posição. Também aparecem alto-falante com som abafado, câmera embaçada e aparelho que aquece sem motivo aparente. Em todos os casos, o diagnóstico vem antes do orçamento: se o problema não for o que você imaginou, a gente explica e não mexe no que está bom.</p>
                  <h3 className="font-display pt-2 text-[20px] font-bold tracking-[-.03em] text-[#edf8f4]">O que está incluído no atendimento</h3>
                  <p>Peça selecionada, mão de obra e teste de funcionamento ficam no mesmo orçamento, aprovado por você antes de qualquer reparo. O conserto de celular em São Paulo feito em casa evita o custo invisível do deslocamento e o risco de transporte. Modelos iPhone e Android dos principais fabricantes são atendidos; basta informar o modelo exato na <Link href="/avaliacao" className="font-semibold text-[#62ddd1] hover:underline">avaliação rápida</Link> para conferirmos a disponibilidade da peça.</p>
                  <h3 className="font-display pt-2 text-[20px] font-bold tracking-[-.03em] text-[#edf8f4]">Como o preço do conserto é definido</h3>
                  <p>Três fatores mandam no valor: o modelo do aparelho, o tipo de peça e a complexidade da abertura. Um conserto de tela de iPhone não custa o mesmo de um Android intermediário, e um conector de carga pode exigir solda. Por isso não trabalhamos com tabela fixa no site: o orçamento é feito caso a caso, com a peça já definida. Você recebe o valor, decide com calma e só então agendamos o <Link href="/#como-funciona" className="font-semibold text-[#62ddd1] hover:underline">atendimento em domicílio</Link>.</p>
                  <p>Atendemos São Paulo com foco na região oeste — <Link href="/conserto-de-celular-butanta" className="font-semibold text-[#62ddd1] hover:underline">Butantã</Link> (onde fica nossa base), <Link href="/conserto-de-celular-morumbi" className="font-semibold text-[#62ddd1] hover:underline">Morumbi</Link>, <Link href="/conserto-de-celular-vila-sonia" className="font-semibold text-[#62ddd1] hover:underline">Vila Sônia</Link>, <Link href="/conserto-de-celular-raposo-tavares" className="font-semibold text-[#62ddd1] hover:underline">Raposo Tavares</Link> e <Link href="/conserto-de-celular-pinheiros" className="font-semibold text-[#62ddd1] hover:underline">Pinheiros</Link>. Confirme seu bairro pelo WhatsApp para checarmos a agenda do dia. Ficou com dúvida sobre o seu caso? As <Link href="/#duvidas" className="font-semibold text-[#62ddd1] hover:underline">perguntas frequentes</Link> respondem as mais comuns e, se precisar, o time continua no chat.</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="rounded-[20px] border border-[#263f4b] bg-[#142536] p-6">
                  <h3 className="font-display text-[16px] font-bold tracking-[-.02em] text-[#e9f6f2]">Atendimento em São Paulo</h3>
                  <p className="mt-3 text-[13px] leading-6 text-[#8ea7aa]">Técnico em domicílio com hora marcada, orçamento aprovado antes do reparo e garantia do serviço explicada no orçamento.</p>
                  <address className="mt-5 space-y-2 border-t border-[#263f4b] pt-5 text-[13px] not-italic leading-6 text-[#9fb6b8]">
                    <p className="flex items-start gap-2"><MapPin size={15} className="mt-1 shrink-0 text-[#62ddd1]" />{ADDRESS}</p>
                    <p className="flex items-center gap-2"><Phone size={15} className="shrink-0 text-[#62ddd1]" /><a href="tel:+5511976107921" className="font-semibold hover:text-[#62ddd1]" data-testid="link-content-phone">(11) 97610-7921</a></p>
                    <p className="flex items-center gap-2"><MessageCircle size={15} className="shrink-0 text-[#62ddd1]" /><a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-semibold hover:text-[#62ddd1]" data-testid="link-content-whatsapp">Falar no WhatsApp</a></p>
                  </address>
                </div>
                <div className="rounded-[20px] border border-[#263f4b] bg-[#132638] p-6">
                  <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#6e8d92]">Navegue</p>
                  <nav aria-label="Links internos sobre conserto de celular" className="mt-4 flex flex-col gap-3 text-[13px] font-semibold text-[#a9c6c6]">
                    <a href="/#servicos" className="hover:text-[#62ddd1]">Serviços de conserto de celular</a>
                    <a href="/#como-funciona" className="hover:text-[#62ddd1]">Como funciona o atendimento</a>
                    <a href="/#depoimentos" className="hover:text-[#62ddd1]">Avaliações de clientes</a>
                    <Link href="/avaliacao" className="hover:text-[#62ddd1]">Avaliar meu aparelho</Link>
                  </nav>
                </div>
                <div className="rounded-[20px] border border-[#263f4b] bg-[#142536] p-6">
                  <h3 className="font-display text-[16px] font-bold tracking-[-.02em] text-[#e9f6f2]">O que conferimos antes de fechar</h3>
                  <ul className="mt-4 space-y-2.5 text-[13px] leading-6 text-[#9fb6b8]">
                    <li className="flex items-start gap-2"><Check size={14} className="mt-1.5 shrink-0 text-[#62ddd1]" />Toque e brilho em toda a extensão da tela</li>
                    <li className="flex items-start gap-2"><Check size={14} className="mt-1.5 shrink-0 text-[#62ddd1]" />Carga, conector e reconhecimento do cabo</li>
                    <li className="flex items-start gap-2"><Check size={14} className="mt-1.5 shrink-0 text-[#62ddd1]" />Câmeras, alto-falante e microfone</li>
                    <li className="flex items-start gap-2"><Check size={14} className="mt-1.5 shrink-0 text-[#62ddd1]" />Sensores e conexão Wi-Fi/móvel</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#101e2e] py-24" id="duvidas">
          <div className="container-narrow grid gap-12 md:grid-cols-[.7fr_1.3fr]">
            <div><p className="eyebrow mb-5">Ainda com dúvida?</p><h2 className="font-display text-[37px] font-bold leading-[1.04] tracking-[-.05em] text-[#eff8f4] sm:text-[49px]">A resposta pode estar aqui.</h2><p className="mt-5 max-w-[300px] text-[14px] leading-6 text-[#8ea7aa]">Se não estiver, é só chamar no WhatsApp. A gente responde de verdade.</p><a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="whatsapp-cta mt-7 inline-flex items-center gap-2 rounded-full px-5 py-3 text-[12px] font-bold" data-testid="link-faq-whatsapp"><MessageCircle size={15} /> Falar pelo WhatsApp</a></div>
            <div className="divide-y divide-[#29414c] border-y border-[#29414c]">{faqs.map(([question, answer], index) => <div key={question} data-testid={`faq-item-${index}`}><button type="button" onClick={() => setOpenFaq(openFaq === index ? null : index)} className="flex w-full items-center justify-between gap-5 py-5 text-left" data-testid={`button-faq-${index}`}><span className="text-[14px] font-semibold text-[#d9e9e5]">{question}</span><ChevronDown size={17} className={`shrink-0 text-[#62ddd1] transition-transform ${openFaq === index ? 'rotate-180' : ''}`} /></button><p className={`accordion-copy -mt-2 max-w-[650px] pb-5 pr-8 text-[13px] leading-6 text-[#8ea7aa] ${openFaq === index ? '' : 'hidden'}`} data-testid={`faq-answer-${index}`}>{answer}</p></div>)}</div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-[#62cfc4] py-20 text-[#102432]">
          <div className="container-narrow relative z-10 flex flex-col items-start justify-between gap-8 md:flex-row md:items-center"><div><p className="font-display text-[11px] font-bold uppercase tracking-[.2em] text-[#246c6d]">Seu próximo passo</p><h2 className="mt-3 max-w-[650px] font-display text-[38px] font-bold leading-[1.02] tracking-[-.05em] sm:text-[54px]">Seu celular merece <br />um cuidado melhor.</h2><ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[12px] font-semibold text-[#14484a]"><li className="flex items-center gap-2"><Check size={14} /> Orçamento antes de qualquer cobrança</li><li className="flex items-center gap-2"><Check size={14} /> Peças selecionadas</li><li className="flex items-center gap-2"><Check size={14} /> Garantia explicada no orçamento</li></ul></div><Link href="/avaliacao" className="shine-button flex shrink-0 items-center gap-3 rounded-full bg-[#102432] px-6 py-4 text-[13px] font-bold text-[#e4f5ef]" data-testid="link-bottom-assessment">Fazer avaliação gratuita <ArrowRight size={17} /></Link></div>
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
          <Link href="/" data-testid="link-footer-home"><BrandMark /></Link>
          <p className="mt-4 max-w-[270px] text-[12px] leading-5 text-[#718b91]">Conserto de celular em São Paulo, em domicílio, com transparência e cuidado.</p>
          <address className="mt-4 text-[12px] not-italic leading-5 text-[#718b91]">
            <span className="block">{ADDRESS}</span>
            <a href="tel:+5511976107921" className="mt-1 inline-block font-semibold text-[#8ba7aa] hover:text-[#62ddd1]" data-testid="link-footer-phone-text">Telefone: (11) 97610-7921</a>
          </address>
        </div>
        <nav aria-label="Navegação do rodapé" className="flex flex-col gap-2.5 text-[12px] font-semibold text-[#8ba7aa] sm:items-end">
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
          <p className="text-[11px] text-[#607a80]">© <span suppressHydrationWarning>{new Date().getFullYear()}</span> ArrumaFone · São Paulo, SP</p>
        </div>
      </div>
    </footer>
  );
}

type AssessmentFields = { name: string; phone: string; email: string; model: string; problem: string; preference: string; notes: string };

function Assessment() {
  useEffect(() => { updateMeta('/avaliacao'); }, []);
  const [fields, setFields] = useState<AssessmentFields>({ name: '', phone: '', email: '', model: '', problem: '', preference: 'Em casa', notes: '' });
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
        <div className="container-narrow flex h-[76px] items-center justify-between"><Link href="/" data-testid="link-assessment-logo"><BrandMark /></Link><Link href="/" className="flex items-center gap-2 text-[13px] font-semibold text-[#a5b9bc] hover:text-[#62ddd1]" data-testid="link-back-home"><ArrowRight size={15} className="rotate-180" /> Voltar para o início</Link></div>
      </header>
      <main className="grid-lines">
        <section className="container-narrow pb-20 pt-16 sm:pb-28 sm:pt-24">
           <div className="mx-auto max-w-[760px] text-center"><p className="eyebrow mb-6">Avaliação sem compromisso</p><h1 className="font-display text-[42px] font-bold leading-[.99] tracking-[-.06em] text-[#f0f8f5] sm:text-[64px]">Avaliação para conserto <br /><span className="text-[#62ddd1]">de celular em São Paulo.</span></h1><p className="mx-auto mt-6 max-w-[520px] text-[16px] leading-7 text-[#9fb8ba]">Conte os detalhes abaixo. A avaliação é rápida e todas as informações chegam por e-mail à nossa equipe.</p></div>
          <div className="mx-auto mt-14 max-w-[760px] rounded-[26px] border border-[#2a4550] bg-[#122336] p-5 shadow-[0_22px_65px_rgba(1,9,18,.25)] sm:p-9">
            {submitted ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center text-center"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#5edbd1] text-[#0e1a2b]"><Check size={30} /></span><h2 className="mt-7 font-display text-[30px] font-bold tracking-[-.04em] text-[#eff8f4]">Recebemos sua avaliação.</h2><p className="mt-3 max-w-[390px] text-[14px] leading-6 text-[#9fb8ba]">Avaliação enviada com sucesso! Entraremos em contato em breve.</p><button type="button" onClick={() => setSubmitted(false)} className="mt-8 text-[12px] font-semibold text-[#7fa0a1] hover:text-[#62ddd1]" data-testid="button-edit-assessment">Enviar outra avaliação</button></div>
            ) : (
              <form onSubmit={submit} noValidate data-testid="form-assessment">
                <div className="mb-8 flex items-center justify-between border-b border-[#29434d] pb-5"><div><p className="eyebrow !text-[10px]">Passo único</p><p className="mt-2 font-display text-[19px] font-bold text-[#e9f5f1]">Fale um pouco sobre o aparelho</p></div><span className="rounded-full bg-[#1b3e49] px-3 py-1.5 text-[11px] font-bold text-[#69ddd3]">1 / 1</span></div>
                {error && <div role="alert" className="mb-6 rounded-xl border border-[#b96b63]/50 bg-[#4b2529]/40 px-4 py-3 text-[13px] text-[#f2aaa0]" data-testid="status-form-error">{error}</div>}
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block"><span className="mb-2 block text-[12px] font-bold text-[#bfd4d2]">Seu nome *</span><input value={fields.name} onChange={event => setField('name', event.target.value)} placeholder="Como podemos chamar você?" autoComplete="name" className="form-input" data-testid="input-name" /></label>
                  <label className="block"><span className="mb-2 block text-[12px] font-bold text-[#bfd4d2]">Telefone / WhatsApp *</span><input value={fields.phone} onChange={event => setField('phone', event.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="(11) 99999-9999" className="form-input" data-testid="input-phone" /></label>
                </div>
                <label className="mt-5 block"><span className="mb-2 block text-[12px] font-bold text-[#bfd4d2]">Seu e-mail *</span><input value={fields.email} onChange={event => setField('email', event.target.value)} type="email" autoComplete="email" placeholder="voce@exemplo.com" className="form-input" data-testid="input-email" /></label>
                <label className="mt-5 block"><span className="mb-2 block text-[12px] font-bold text-[#bfd4d2]">Qual é o modelo do aparelho? *</span><input value={fields.model} onChange={event => setField('model', event.target.value)} placeholder="Ex.: iPhone 12, Galaxy S22..." className="form-input" data-testid="input-model" /></label>
                <fieldset className="mt-6"><legend className="mb-3 text-[12px] font-bold text-[#bfd4d2]">O que aconteceu? *</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{problems.map(problem => <button type="button" key={problem} onClick={() => setField('problem', problem)} className={`rounded-xl border px-3 py-3 text-left text-[12px] font-semibold transition-colors ${fields.problem === problem ? 'border-[#62ddd1] bg-[#1b4a50] text-[#76e4d9]' : 'border-[#2d4a53] bg-[#172c3d] text-[#9eb7ba] hover:border-[#548f91]'}`} data-testid={`button-problem-${problem.toLowerCase().replaceAll(' ', '-')}`}>{problem}</button>)}</div></fieldset>
                <fieldset className="mt-6"><legend className="mb-3 text-[12px] font-bold text-[#bfd4d2]">Como você prefere ser atendido?</legend><div className="grid gap-2 sm:grid-cols-2">{['Em casa', 'Combinar pelo WhatsApp'].map(preference => <button type="button" key={preference} onClick={() => setField('preference', preference)} className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-[12px] font-semibold transition-colors ${fields.preference === preference ? 'border-[#62ddd1] bg-[#1b4a50] text-[#76e4d9]' : 'border-[#2d4a53] bg-[#172c3d] text-[#9eb7ba] hover:border-[#548f91]'}`} data-testid={`button-preference-${preference === 'Em casa' ? 'home' : 'whatsapp'}`}><span className={`h-3 w-3 rounded-full border ${fields.preference === preference ? 'border-[4px] border-[#62ddd1]' : 'border-[#78979a]'}`} />{preference}</button>)}</div></fieldset>
                <label className="mt-6 block"><span className="mb-2 block text-[12px] font-bold text-[#bfd4d2]">Alguma observação?</span><textarea value={fields.notes} onChange={event => setField('notes', event.target.value)} placeholder="Quando começou, se o aparelho liga, detalhes importantes..." className="form-input min-h-[105px] resize-y" data-testid="input-notes" /></label>
                 <div className="mt-8 flex flex-col items-start justify-between gap-5 border-t border-[#29434d] pt-6 sm:flex-row sm:items-center"><p className="flex max-w-[330px] gap-2 text-[11px] leading-5 text-[#7f9b9e]"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#62ddd1]" /> Seus dados são usados apenas para responder sua solicitação.</p><button type="submit" disabled={isSubmitting} className="shine-button flex w-full items-center justify-center gap-2 rounded-full bg-[#62ddd1] px-6 py-4 text-[13px] font-bold text-[#0e1a2b] disabled:cursor-wait disabled:opacity-70 sm:w-auto" data-testid="button-submit-assessment">{isSubmitting ? 'Enviando...' : 'Enviar avaliação'} <ArrowRight size={16} /></button></div>
              </form>
            )}
          </div>
        </section>
      </main>
      <footer className="border-t border-[#223946] bg-[#091521] py-7"><div className="container-narrow flex flex-col justify-between gap-3 text-[11px] text-[#718b91] sm:flex-row"><span>ArrumaFone · Assistência em domicílio</span><span>{PHONE_LABEL} · São Paulo, SP</span></div></footer>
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
        <div className="container-narrow flex h-[76px] items-center justify-between"><Link href="/" data-testid="link-review-logo"><BrandMark /></Link><Link href="/" className="flex items-center gap-2 text-[13px] font-semibold text-[#a5b9bc] hover:text-[#62ddd1]" data-testid="link-review-back-home"><ArrowRight size={15} className="rotate-180" /> Voltar para o início</Link></div>
      </header>
      <main className="grid-lines">
        <section className="container-narrow pb-20 pt-16 sm:pb-28 sm:pt-24">
          <div className="mx-auto max-w-[640px] rounded-[26px] border border-[#2a4550] bg-[#122336] p-8 text-center shadow-[0_22px_65px_rgba(1,9,18,.25)] sm:p-11">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#5edbd1] text-[#0e1a2b]"><Star size={30} fill="currentColor" /></span>
            <h1 className="mt-7 font-display text-[30px] font-bold leading-[1.05] tracking-[-.04em] text-[#eff8f4] sm:text-[40px]">Obrigado por confiar <br /><span className="text-[#62ddd1]">na ArrumaFone.</span></h1>
            <p className="mx-auto mt-5 max-w-[430px] text-[14px] leading-6 text-[#9fb8ba]">Estamos abrindo o formulário de avaliação do Google. Se não abrir automaticamente, use o botão abaixo — leva menos de um minuto e ajuda quem está escolhendo uma assistência.</p>
            <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" className="shine-button mt-8 inline-flex items-center gap-2 rounded-full bg-[#62ddd1] px-7 py-4 text-[14px] font-bold text-[#0e1a2b]" data-testid="link-google-review">Abrir avaliação no Google <ArrowRight size={17} /></a>
            <p className="mt-6 text-[11px] leading-5 text-[#7f9b9e]">Sua avaliação fica no perfil da ArrumaFone no Google Maps, visível para todos.</p>
          </div>
        </section>
      </main>
      <footer className="border-t border-[#223946] bg-[#091521] py-7"><div className="container-narrow flex flex-col justify-between gap-3 text-[11px] text-[#718b91] sm:flex-row"><span>ArrumaFone · Assistência em domicílio</span><span>{PHONE_LABEL} · São Paulo, SP</span></div></footer>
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
      className="whatsapp-cta whatsapp-floating inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-[13px] font-bold"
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
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')} ssrPath={ssrPath}><Router /></WouterRouter></TooltipProvider></QueryClientProvider>;
}

export default App;