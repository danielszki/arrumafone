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
      <div className="phone-float device-shadow absolute left-1/2 top-1/2 h-[278px] w-[143px] -translate-x-1/2 -translate-y-1/2 rotate-[4deg] overflow-hidden rounded-[29px]">
        <img src="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCANDAa4DASIAAhEBAxEB/8QAHAAAAgIDAQEAAAAAAAAAAAAAAAECAwQFBgcI/8QAVRAAAgECAgYDCgkIBQwCAwEAAAECAxEEBQYSITFBUWFxkQcTIjJSgaGxwdEUIzNCYnKio7IVJDRTY3OSwhYlNWSCJic2Q1Rlg7PD0uHwRJMXN4R0/8QAGgEAAwEBAQEAAAAAAAAAAAAAAAECAwQFBv/EACYRAQEAAgEDBAIDAQEAAAAAAAABAhEDBDEyEhMhQSJRBTOBFGH/2gAMAwEAAhEDEQA/APmoABHrOK0W2BYYDIAAACGwsAzCQxoTEQANwgAAaXNDYwiA7cwsACHawtl949/UAAmSEBEhvoAGgBXYJ7B2BgZbwQLcNbgBdQEhMCJiJWDcBojTC4gBvmIdgSACwtxJiSEAIdnwTFsW9pdbDsDEW0KFavJRoUqlWT4U4OXqNxhNENI8Yr4XIM1qLmsJNLtaRHrxneqmNv00VxXZ10O51pZPfkeJh+8lCHrkFTuc6Wwi2shxc1+zcJ+qTF7uH7P0ZfpyIjZZnkuaZU7ZnluNwbvb4+hOC7WrGvaa37yplL2pWWd0UPiADIIbXIXElcATQhsQAmFhiYj2XEGACNNAkNIb2FoRGG9AkMBdI1tABEYgW0YwTdgBghAAgYbRgAMT3ABcXIEPoYGiNbhtDtsAAAsMREA7Datv2DJEECcW7KSb6NpscFkmbY9pYHK8wxF/1WGnL2E3KTvVSW9o11gOj/oTpHGOtiMseFjzxdenQt/HJBHRWULfDM8yDDc18N79JeampEXmwn2qced+nOWCx00skyDD/pWlPfOawuXVJembghJ6GUHtq55jXyc6NBPs12RepwV7OTmrXE7Le0us6eedaL0F+baLqtbji8bWqeiOoir+m1PDv8wyDIcLbc1go1JLz1HMi9VPqKnB+656mu+S1aa15coq79BtsHoxnuOSeEyXM6yfGGFnbttYyavdN0iUXDD4+th4eTh1CgvsRRo8fpVm+ObeKxuJrX/W16k/XIi9Vl9RU4Y6JaD5/BXxeFw2BjzxuNo0LeaUr+gI6K0abtjNJtH6L4qlWqYh/dwa9JxMsdiG766i/oxSK5V60/GqzfXJkXqM79qnFi79ZLo1Q24rSTF17cMJlrS7ak4+ohKtoThd9DOsc1+txlKgn5oRk/Sefttva7hZsi8ud+1TDGfTu3pNo3Q2YTRXL39LE4jEYh9mtFDfdBnRi44DLMowa3Xw+W0k/wCKeszhNV8h6khayp/EdfLui6RRoqjRzXH0qK2KFKv3pL+BI0+L0mzTFyvicXiKz51a9SfrkalU3xY+9rmHt5DcZMsyry3qn/AmTo5viaTvTai+cW4v0NGH3tcxOn0j9vIbjsMn7omfZctSnmGKlRex0qs++02umMveZeI0gw+ZKValg8HCo9tWjGnejU6XDZKD6YvznBODXSEJypzUoScZLc1saJ+ce593axyrB51GX5Cc6OYxV5ZXXleU+mhP/WfVdpctY557HKLTUouzTVmnyaFh8VHFJQq+BiIu8Kkdjv0cmdMqNXSqbw2I1YaVU4a1GpujmcEvFf7W25/O3PwrX3w6izv8xllxy9nNAQjUvNwnF06q2OMlbaWWOvHKZTcYWWfFITGIZGIYMAiA7CEa4iwbHxNEojuD2hYQNAJMYEOFxLcG9AMzDewGBEt4xwhKdSFOEZTqTdoxiruT5JLedDS0VxdKzzfE4XK09ve68nOs1+6gnJeexGfJjj3qpjcuznQsdLUpaKZeksRiMyzCot61qeFh2eHL1FT0nyLCxtgdHctbXz8QquJl9qSj9kwvVYztGk4L91z7cVvku0y8HluOxsksFgcXiXyo0Jz9SNxHukZjQio4KGHwkVsSwuDoUbedQb9Jr8dp9nuLTjVx+MlF8J4qo12Jpegi9VfqKnBPus6GhWkso60slxlGPlYhRortm0TjofjYv88zLIsHzVXMISa80NZnI4jNsVXlepKLfNx1n2u5T8PxVrLEVIrlF29RF6nOrnFi7t6NZTQini9KcK+awmBr1fTJRXpKp4fRHDfKZhnWKf0adDDr0yk/QcFOpOo7znKT6XcjZkXlzv2foxn07x5tohh18Vk2IxDXHFZjN381OEfWQlplluH/AEDR3JqTW6UsJKs+2pN+o4dQk+DH3uXIn88lfEdrPuiZyoWwmJp4NcsNh6VG38EF6zV43S7OMYmsVmmOrJ8J15yXY5W9BoFSfFofeubCceQ9UXVMbOcnJtuXOyv6it4qo97b65MSpx6RqEVwK9rIvVEHWl9Ff4ULvlR/Ol5i3VXBIB+z+6PUp1ZS3psO9yLm0t4nOPND9vGd6Xqqvvb5oapLiyxO+4LFzjxHqqCpx6R6sVwJCH6JPot0bOSGwAZEAAMwFw4ghgAAImgEZx1l0kgFZvuIo2p9J0WXVJZnge9RlKGYYZ99w1SLtLWW3Vv02uuldJoKi2XMjKsRLD46lOMnG7S1lw5PzOzOaz03S58vTaWTUu6TkdXOcDGFPP8ACpRzKjTVu+PhXS+l876Sb4nBYzB4rL67oY2nKMk7KTW83+iuklfQjuhYXOsND82m1OvQW6pRk/jIW6HrW6Uj6n0s7nOj+muXLGZXKmu/01VpyjukpK6a7TTjzuNTljMo+NGkI6jT7Q/MNDc6eBzCEtSa16NS2ycb27Ucw1tud8ss3HNZq6IBvcICAAgAJcQb2BYZREtgMYACWwkRtdkhkTREkGqBhGdluX1Ma3JzVHDRfh1pK/miuL9C4sycryqNXDTx2Pk6OAhdJ3s6slviuhcX5ltZp86ziWMfeMMu9YSOyMIq117uj2nLzc+vxxbcfHv5rcT0ioZOp0cjg41GrTxGt8ZLrmttuiNl1nN4vMcVinLvlVqLd3GOxf8Akro4Zz2y8GJkxpU4boq/NnPjxZZ/NaXkmPwwFCT3RZJUZvhYzpEGzT2JO9T7lrF7y77WkPvKXEukRD28T9VQ71HpH3uK4Ehscxn6G6ikluSGAFaB8BOy2se5GPOTk+gjPP0wYzax1I9InVXIqsFjH3cl+mJuq+SDvsughYYvXl+z1A5yfETb5sGIndpgdgW1mVQowlCcqkrWjdbN7vu9o8cbldQrdMaEtVl9zHe8vW5GvDb2LIDEBsgAAxggAAMAHEYgQDEIAQxAA1dFL2MuKp+MzLlnxtWLp8aqeIwuUYmfiOp3qo+UZJN+nXPQ+5/3UMw0MrLJMzcp0sFOWH270k9h5or1NENb9XVi+xv/ALzfd2HBfB9MfhVKNoY/A4TGq3OpRi5faTMpdKe291nNcp7oXc6qYnBVKc8yy1/C6SXjOG6pH+Hb/hPmpluSZ1iMsxlKpCclTvqzjfZKD2NdjZCrFRqSinsTaXUdnBluWOflnztAAA6GQDgAhBYLiMLXKSEFxpbQsMDcAAwANjkWXflHHalSUqeFpRdXEVUr6lNb7fSbailxbRr0dHnFX8gaLUMHT8HGY5RxOIfFJr4qHmi3N9M1yMefk9GPw048fVWl0wzv8oYr4NhaccPgqNoU6EHeMIrdG/G2274ttmnw1CyU5rqRXhKXfKmtLxVtfSZ7Obh49/lWvJnr4iInuJWIs6WEQkyD3EpEJPaRa0iMhAxkrJDEMAAAAJGp4jMdcTJkrxa5mNtTZhzT520wMBXAxWYC2j1ZPgx6oJiJ97lyH3qXQP0ZfotxBbGWOq9WyDvXNko0kt7ZU48i9UVQWtIvBJLYtiA3ww9MTbsAFwLICGAAgGIRgYgGDBgBJELiNgABVV8YtZVV3oz5PFWPd0OXLX0Pxy5Tv9qmekd1HL1isHobiGttTRzC3fU5o88yVf5I5o3w2/apnsGmVLvuj2gja2rR6l/zJGUi3iGMy5wvqplavqRvvtZnc4nL1NPYcfmVHvGNq0/JkdPBNZVjy9mMA2B1MCAAALAAEUkAAAAgGABtNGcBDMc7wmHrO2HctevLlSinKb/hTNfppmU80zyvWqWTcnJxW5N7bLqVl5jf6MJUMszfGO6k4QwkH9duU/sU5L/EcSpPEY1zltc5OTODqLcs/S6eKenHbNow73SjHjvZPiD3gdUmppz27+QyuRYQmFOKmQkTkRZnWsQsAwJMgGIAAEMZgTSe9AwFZvuEdSK4D1UtyQwFMZ+j3QAAMAAAAAAQAwAYwiA2AAkAAAAAAAAAMQIAAQADEABVV8ZFxTV8Yz5PFWPd0mUy1dFMZC3y03C/LbB+w9az3NqOIy3RXDyhKk8Lk9LDuTd1J6zd+jeeUZeraE46TSve6fL4ymj1/TTB0Hh9FIxpxpTej+FqSlBWvJ62189xnipopUk1dbmefaUx1M9xKX0fwo7KccTgbyg9ek9/FdnA4rSGt8JzjEVdXV1rbL3+ajp4PJly9mtAaEdLnADsKwBYAwKIhgAEAAcd4xXSP810DjUW+tVxFV+aNOlH8UzicvjerJ8kdtpLNUdB8ppLfOhrfxYiq/VBHG5evBqPqR50/LmdeXxxstbR2BAdrlRkVy3lrK57xU8VUiEiciEtxlWsRQABKhcAAYAAAAgDgAGABDAEDGIAAGKwAAMTAGJgAGQDEIEMQ+AwAABAAABQGIdgFAQD4CAHcpqeMWlVTxjPl8VYuowmzQbE9L/6kPce26bwtidHYeRo7gV2qbPEqfg6C1HznFfbfuPcdPtmd5dDhDI8vj93J+0yx7rctJNLkecaTqMc/wAbGCUYqS2L6qPSZNWPNdJ3fSDHv9p7EdfD3Y8vZrBMAudLnNAhDAJgADSAABgDjvQhoCbvTedsgySnywlD098l/Mcvl/yU+tHQab0nh8NgaUmm3RoS2dNGMrfaNBl6+Jk+k87i+eR2cngykMEB2uQFVRFrK6gqrFS9xB7icmVy3GdaxFgICFmMQDICGDAwIYmAMBWAAYhgAIYmMABDYgEHAAEwMAACAAA4gAIYACGACAAAAEAwYAiqp47Liip47MuXsrF1T2aCxXlVaf4p+49y7oq1dKYw8jLMDD7k8NrbNDsFHyq9Nemoe690r/TbFx8jC4OHZQj7yMe6/pykldM8x0h257j3+2keotbTyvO3rZzjnzrz9bOrh7sObswRraFtg0dLAAJjYiSAALIDEMZAHufUIJeJLqYg3fdLjqYrCx5UaEezDUTnMBG2H/xHSd1N2zaEfJaj2U6a9hz2X/oq62ed0/m6+bwXBYYM7nJsrFcy0hUVmFhy/LHkiqW4tmVsxrfFW0CGBKwAABAAAAAAAAAAAAAAAAAQGYgQAIAAAMCAYAgABAACAAAAAAAAFQAYAAIpn4zLyifjsy5eysXWV4/5K5THysTTX4/ee4d0h62nmbp/N+Dw7KEPeeL4iH9QaPwXz8TT/wDfSezd0j/9gaQrliKceyjTIx7r+nO8V1nk+aO+Z4x/tp/iZ6tFvWj1nk+YPWx+JfOrP8TOrg71hzfTHC4AdDnN7hMEMYTAdgLSBWJCYAge2Ml0MEiylHWqwjzaQr2Od247rGzSKpHyatRdjS9hzuA/RY9bN73Vp62lOK27sRX/AObJew0mXx/NYef1nn9NPzrp5/FeKxNoLHfI49oMhULWQqLYFVGLJFUi+aKZGFb4q2rAhyBELHELErAMiC20fAACDAdtomIwADQwQwDiAIAAAAABAgGJgcIAQAZiGIAAuAADAQ0IEADECAYBoEiifjsyDHn4z6zLl7Kxd5UWtgtFKfPF0l+H3nrndElrd0HSVr/bWuynBew8mox1sTodT8rF0dn/ANfvPVNOZa2nWksv941V2WXsIx7r+miS8JdaPJMU74qs+c5es9ddm11nj9R/GTfOT9Z1cH2w5iEw4De46Y5whsgmO/IBpbYBgWghgAwDIy2HfMxwsPKrQj2yRj8DZaM0++6R5VT8rF0V9uJOfjTx7xT3R56+kuKf7as+2rNmFgVbBUur2k9OJ98z+vLm5S7ZyYYNWwdH6pwdL5V09R4xZwESsDR3uRBohNeCWkZrYAYc0Uy3mRURRIxyb4oWAOIrmbQwuAAAwAABA0MQArDGIDILDsNgEA4ErCaECAAAE1cTJCsBykNAAGTAbAQIAAAYAAAhgAAxAAFAjGl4z6zJMZ+M+sx5u0Xi9Ky6k56Q6C0eMsdRX/JPQtLp62mOkMueZYj0Ta9hxOjtPvmnugNLnjqXrp+47DSeWvpPnkueYYl/eyIx7ra5StLqPIp+M+s9Ye6T6GeT22nX0/2w5vokBJittOlzlw3Baw2FhBaAhmiAA+AACNzoVHW0vyRf32j+NGmN9oEr6Y5Q/JxCn2Jv2EcnjVYeUc3pTPXzVy5wi+3aZeGX5pR+qjXaQO+ZPopw/CjaYdfm1L6i9Rx9J3rfqe0SS2g0WJbBNHdHIqaItFriRaEGFVW1mNIza6tJsxZraZZRvhVIDYIzaEJjsJgYAAsAMQDECGILgAMQwBDAQArAltJAGjRYiTEGgQIGJ3EZiAAMgGAAIAAAAAOIiMQMABreYr8bzmUYq2yRjzfS8Hr+iEdbuo9z+H98pv7UfcdFnctfPM0l5WNxD+9kaXQOGv3Y9AoP5uIUuxv3Gyx09fG4uXlYitLtqSIx7rYs5WhO/kv1HlKZ6liJauGqyfCEvUzyxbl1HZ0/25+b6NiXSMOJ0MCYILBbZtEFgw4AaIMAAAR0OgX+lWDl5Eas+ylNnPs32hGzPnJ7oYXFS7MPUM+XwquPyjlNIVbNqq5Rgvso3FGNqVNfRXqNLnktbN8Q/pW9CN/CNoR6l6jk6T7b9T2gSE0TYrHY5UGiEkW22EGhhjYiPgpmDNbTZVY+A1xNfMjJeFUtCJSItbDKtojd8BWJbkIFBLYAX27BX2iBgCANAgGxcgBgANBoFYaQWGMiYDEAITJcRMRogNiJMhgAGQAAAAC3jAAAAAAAOIET3FFNXqxXSi+W5lWGWtiaS5zS9JhzfTTB7T3PFfu3aGR8mUpdjqe4sU9dzl5U5vtk2Luax1+7nowlt1KdaXYqxDDJvD03zVyMVqsw2YHEvgqU/wALPMFuR6Zm8tXLcXd/6qXqPMzt6ftXNzfRgK4HQxCAAFQsW4ECGWgBuBDsMEb/AENjfH46Xk5di39zJe00J0ug8VLEZs3wy2v6dVe0y5vCr4vOOJzn+2cUuVVr0nSLckc1mnh51iumvL8R03A5ek+2vUfRWQrE0tg7HbpzK2iMki2S2EGhBRJbTX1o6smjZyiYWLhaV+YrPg8bqsJkGWyRW0Y1vEAHYLCUVhWGNhoI2sMTGAAAAAAA+AwQAAaAEPiD3CCIBbYAGQhhYmwyAAEAIYAZDAEAoAYWAgACGBLxWV4FXxuHX7SPrLJeI+oWWK+ZYVc6sfWc/P3jTB7X3KdvdwyaX6vBYif2KrMfCytgqEudOL9Bf3KtndgpVP1eUYqf3VT3mHhL/AMOv2UfUiMFVjZzK+WYv91L1HnR6HnF/wAl4z91L1Hnr3nb0/aufm7whgB0MQIBcRULWMANEBDEIAlxOk0Kk4LOZrhgHHtrUV7TmjpdEI/meeS/u1KPbiKXuMef+utOLzjh6z75m03zrt/aOqa2s5Oh4WZQ6avtOt3s5+k7Vp1HeGhgh2OxzItCcSe0bWwAx5xfAxMTC8H0GwaKKkLpiJpprbYrZkVo2bT3lEkZWNsb8IMi95NkSWkJAG4GBkAAAMAAAQwAAAAAAEwYAARZIiIyAbEAMViSdhcRGVhDbCxIIkKwIYNoADgBEFhgM0Z+JLqJ5ItbOMEudaHrRCp4kuou0dV89wC/bR9Zzc3eNMOz1/uXyt3Tswqfq8gxUvuX7yjCK2DodFOPqRLuYv8Ay70in+r0bxL6viV7yFOWrh4LlFeojBVYeey1coxj/Ztek8+e87nPp3yfF/VX4kcMd3B4ubl7gABG7ImMBMAtuAhloCCwAAFjqdErRyPPpPisLH72/wDKcujo9HpOGjmcyW7v2GXorP2GHU/11pw+ccNgNuYUP3i9Z1qVzkssV8ww/wBdHWQZj0njV9R3iaJIihnU50krggRNIYQkt5XKJkauwTiAafH0rS1uDMCSsbvGU9em1xW1GnqLmRlFYX6Y73kWTkiLRk2iDAkyNhKA7i4DsMAAAABD4hYAADeFgAAAYACGIATESExGiMAAAGMTQtAh8QEAO4CQwAYIaCwaCFT5OXUZOjKvpBgP3sTGq/JyMvRVX0iwH7y/oObm8o1w7PVe5k7aUaaVPI0aremnBe01OaZpQy5UIVlOVSt4MIU0m2bjudrVzPuh1F8zR6Ue3vaNbgq8MRpJVw1WlTnTw+X1sRHWim41FB6sk+ab2GcuotjaRQnSyrERq06lKTjHwKkXGSvJb0ziDtdJbQymvFLYnFL+JHFHf0/i5OW/IEhiN2ZgAASxIdgiMtBWCwxjCLOgyu8dD81muOKpLso12aA6HD+DoFj3zxvqw8/+45uq/rbcHm4nKVfMKH1rnTwut5y2XNrGU2uF/UdJRxNlaW0z6SfhT6i6yjKTJxKoSjPc7dZZZpnT2YbWJWJori+wsQyTSE4jQ2rgamcLmlxtLUqtcHtN/JGBmFHXpOS3xCzZb1Whmitl80VNGNjeVCwmSZFonS4VgAOIGOIAAA+AcAYgI0AIAAYhsSAwJjAAXELDsHAAVgGKwAmK5KwmIyBrYAIAQ0NIAA2ghgBK63yUjN0SV9IcH0Sb9DMKv8kzYaG/6QYd8ozf2WcvN5Rth2ep9zx2n3Tp+TlEYdtSmjn8mlraY5rt3ZZOK8+qvab/AEAX5h3U6q4YWjT7a69xz2jyvpVn0n83AJds6a9pnOyz0rl/VtTplH1nHI7DSv8As9/Wj62cez0eDxcfL5ATBgbMwIYAFwxAWgAMAIjft6mgFf6WLqvsowX8xoTe43wO57Se7XxOJfZGgvac3V/1t+n8nFZf+kx6mbdM1GXfpHmZtYsz6XwPqPJfCo1uZl0MQ473dGvTJxkdUrmsbeE4TezwZcuBNXi9pq4VGZeGxLXgy2x6R62W9M5PYTjuK4qM1ent6CUXzDR72ciEo3XQy3eRaEHO4yi6VaSts3oxJo32ZUO+UtZb4mlnEnKLwv0x2hFkkRaMrG0qtiZJiYlFcaFYABsQDAAGAwBCGAAkDGhAAAIBmAABAgYAAKwbxgIFYYAAAgYIArr/ACbNjocv68g+VKp+BmuxHyfnNpoWr511UanqOTm8m2HZ6foHs0Z7qNRfOnhad/8A+g0Ojavn+kkr7sJBfe0je6AzX9Au6NN7547CQv8A8aTOf0drqGaaS3UnelBJ2ul8bSIi1elkn8CjFqzco+05NnTaUScsPTve+st/UzmmejweDi5fJEBsDZBAAcRBaMEM0QAAAIG8zqThoDl8fKniZfbpL+U0bNzpH4OhOVLnCtLtrtfynJ1fhG/T+Tj8u+Wf1TZI1uX/ACsuo2FyOn8D5vJYiS3FaJJ2OmMbFkSyMrPYUpk0yoixmU68ovY2jPo141VaWyXM0yZfTnYufLOzTcK63g2Y2GxKtqz2r1GQ07XTvF8RWKmRSWsnfczR4yg6VVrg9xu09pRjaPfaWxeEtqDWz3pz8kVtGTUjZlMkZZRtjVLItFjRFoz00lQsIlYXESiQwAAYCGMAVhgAIViQgBNCJBYAQAAjIBgAJAAIAAAACILeNglYRq8R8l5zbaEK+cy/dSXqNTifk/ObrQVXziX7v+aJyc3m1w7PQ9Blq9zXTapwnm2Dj9qbNPo84qppJOLetJU4y/8Atp+43GhEv80Oks+NTPcMvszZoNHH4Gkb/a0V9v8A8ExdY2ksr0KV7t6yXoZzr3m+0jd6VJfT9hoj0eDwcXL5FwENhfYbMyFYYXEFliQAWkAA0BFxNxpW9XRDJ486DfbXre41C3m30z8HRnJY/wB1pPtqVpe05Os8Y6On8q5HLl4c+ozjBy7fU8xmong8IfL5JJkrkEM3lYrEySZWmSTKTYtTJJlSZK5UqbF8JWZl0MTKD6ORgRZOMtpcrOxuYSjPbDsB3Zr6VRxaadmZtOoqm3dL1juP3EzL6rX5hQ1Z68Vsl6DXTjY6CrBVINPiaevScJNPgRlGuGTCkitoyJRKpIxsbyq2RZNkWTYuEAxMRgEIYGYrDQMZEAxWDQIBiEYCwMV9gA7CYwYBEAGIwIYgAESI8QCnEPwF1m+0C2ZtUfKEfxxNDiPEXWb/AEE2Y7EvlTj+OJx8vm2w7O80PvHuL5lNf6zSCkuyjNmj0a24LSOX95oL01H7De6MeD3DoP8AWaQt9mHfvNBovK+V58+EsZR9VYiLrC0hfgU19N/hRpDb5+797X0n6kadnp8HhHFy+QAANWYAAALgEMpAGwQgBrebfTy0ckyaPH4Hh/wyf8xp0bjujPVwmVU/JwmGX3EH7Ti6ztHT03euSy5bKnmMwxMv8SfWZY+Hwg5fKmMQI1ZHckmRBDhaWIkmVpk0VE1NPaTT2laJplxNXQZkU52aMOLLVI0lZZYtjGopK/EpxNJVI9PAphNl0J3RWts92NVUptNpraUyibTEQUryW8wpwMcsXThntiOJFoulEg0Y2NpVT3iaJtCe8nS5URErCaEeyRIQDgNCABggGFhAgGIDIBiYgGhcRrcABEBtCQGBWJMQgoxPix6zotA7fCMc3wpR/EjncVuidDoPdLMpLhRXtfsOLl862w8Xe5D4HcNylfrM+ry7KC95z+jFv6PZvK3jY+muyFZ+06DLk4dxPRleXm2Nn2U4o5/RpOOi+PvvnmCl93L3kxdavPvlIr6UvYalo2mev46PXL1msPT4fCOHl8qSAYGqCuIYCC4AAtBgIYEHuZtO6Y9XFYSn5NGhHsw9I1b8WXU/UbPuqbM8cPJtHspwXsOHrfp19N9uXy9fFy6zMMbAL4l/WMgrh8Ink8qYIANWZgADlCRJEUSiOJqQ0IZaammTiyuJOO4qVFWxLIuzKbk4s0lZ2L5bY3RjzhdNothLaOSttW4qzaZdNfUiVSRm1Yp7UY04bTnyjowy2oaItF0okWjOxrKpaEyywNEq2qtsAk0DQj2gBKwmB7IAADJgACMgBgAMQAAD3iJCYBEYAI2PivmnRaF7MJmsv2X8k2c5it8eo6HRKWplmbP9lJfdzOLk863x7PQorvfcV0MS3yxuPn+BHJ5FmVKeV4jAOnOOKhiddy+a4qGqvPdM6uvs7kOgkOcswl95BHHYPCww+aSxnfJartrUUvBqPk3yJk+zrGzvbiF5/Wa5Gfm7vXT2Xavs62YJ6nF4Rw8nlSYAI0QLCaGAGuQhoCkAAHsAgle65pmw7q2zSrFR8mtUXY7eww8NHXxFOPlSS7WX91GWtpbjWt3f63/Ml7jg636dfTdq0OA+Q85klGBX5uutmQacXhEcnlQADRrpBDBImkGitKKuSUbHR5Boljs2wyxc50cDlzdlisS2oza3qEUnKb6lbm0dDR0V0fw1u/4jNMbJb3BU8PB+Zqb9QrnIJja8+sxpHpKyrRim/ByrE1P3mPfsiiSwuj0PEyKg3+0xVaXqkh+5/wCFcL+3m6Q0mekKWUQ2U8gypfWjUl65kvh2EgrUsoyeHSsHGX4rlTO/pNw/9ebdbSJRa4Ndp6Os3nB/FUMBT+pgqK/lJPSDGrxMS4fUhGHqSLlqLI8+pUKtTZCnUl9WLZnYfKswq7KeAxc/q0JP2HWVM9zCW/H4q376S9piVcyxM34eJrS66kn7TbG1jlpo5aM5y5eDleMSflUmvWQlornD34JwX06kI+uRtKmJlK+tJy63cxKk1t2LsFlgMc2BLRjMY+P8Dh9bGUl/MVPR3E/OxWXR/wD6ov1XMyU3fYVSqO+8xuLeZ7YzyBrx8xwK6nOXqiJ5JQj42Z0b/RozfsRZOo2UyqO5FkaS1GWU4SO/H1JfVw/vkR/J2BXjYjEvqpxX8w5VGyuU7MWoe6sWCy9ccVL/ABRXsYPDZelso1311l/2lDqMWu+YlRa6OCW7DN9dVsi44VbsLS87k/aUue0hKQjXudFbsNh1/hb9bF3yN9lKguqmjH1gcg2Fs5wl41Gk10Rt6jHqYeE9tG8ZeRJ3T6mNyCLDue2G1ZtNNNcxGbiYqpT17eHHe+aMImzSpdmJgAGQDAAxcV40eo6HRlf1Hm0voSX3cjnsV40eo6TRvZoznEvov8D95wcnnXRj2jvcxWr3LtAIc6GNn21onKy3nW56tTud9z2P+7sTLtrnHyfhDx7HWvzT5aP1TCMzMvl19VGIenxeEcHJ5UmAPoEWkmAPcIFMgYAWyAhgAZmTw182wUPKr012yRjd0SanpPi2uNSo+2pI2Oi0e+aS5TDysZRX3kTSaaT75n1aXO77ZN+087re8dnTdqxsF+jR85einB7MPDqLjfj8Yyz8qYw4DRogR3nZaEZBQxdOebZtT75gKM+90cO218JqpXs7bdSKacrb7pcdnI0KVSvVp0aEXOrUkoQiuMm7JdrPVsyjTy6NLLsM06GBgsNFr50k/Dl/im5Ps5GfJlr4VhPuo5lj6leo6laetKyjGySUYrdGKWxJcEthqa2KdntK8TX3u5rqtVt2JxxPLJlvESfEj8Idt5guT5hrMuRFrMeId94u/t8TEbdx8jSM7WSqrsJ1XcobE2aRFXd8dhd8buU6wNmkZVZr9JTUkNuxCW7aUhXKRRUbL5LYUyizPKNcaplJlci2SK5GNbyqpbyuT7C2RTIlZX27RNiZFyFTgb2EXYbZFk1QuJsLiuA2aYLeRRJMAvpK8kuD2Pzmva1W1ydjPo314rpRh1tlequU36x08VdgJMQlEIYhGxcV466jf5LPV0Uzbb/7sXtNBi/lF1G7ytW0UzN8/wDugcHJ510Ydo9M0qWpoT3PYf7mnLtrs4uXjI7TTjwNHNAqfk5BB9tWTOLW8ePY61uY/pH+FGLcysw24h9SMVHp8fhHBn5UMSGBaSZF7yTEI2QAXAtmAGAw3Ghi1tLcl/8A9lF9k0zl9Jpa2bTb8mPqOr0KX+VmVPya6l2Jv2HI6Q/2rU6Iw/Cjzut8o7em8anhV8RDqLiGHXxFPqRZY3wnxGGV+aESSEhmiHSdzqnGemmUymrxo1XiGv3cZT/lOjxc243k7ye1vpOf7nWzSVT8jCYqX3E/ebvGPZYyz8mmPZrK822zHZbU8ZlTKiKEOwkNFJpiDgJjiT33E2JPaJs0iabZG4rkH1lSs7E7g2QuGsWixIhJILivcBPhTUW8pki6oUzMco3xqqRXJFsiuRk1iqW4g91yyRW0BoiYwYlIittJPeRb2iBEkR3kogbIwqvXp/WXrMKv8vV+u/WbDB/pNH68fWa+p8pN85P1lUYqwGJiUTAYrEmw8V8r5jf5eraHY983/PTNBifln1I6LD+BoRiXznb7cfccGflXTj2j0fui+BgtDafkaPYb0ykzib2O07pjtiNGoeTo/gl2qTOJb2jx7HWuxzviJeb1FHAtxXy8ik9Tj8Y8/LyoALAVogIYCC0AGWgDQgGG90K2aS4OT3QVWb81Kb9hx+kDvm+I6Gl6Edfoc7ZzKXk4XEy+4qHG5475vi/3jR5nWX83b03gzKK+Kh1IkKkvi49SJWOzHs5r3BJLYJIditE6jueL+ucXLycBifTC3tNnj3Zuxre5/szDMpcFgKvplBe0zsdLwmZZeS52YEntI3Cb2kWxxKYrkbhceyT3IhIHIhKRcSdxNkWxXLiKbZEjJiuVKipXFcTZEe01O4nIg5EWxpTmUPYWN7CuTJyi8ahIpZbIrkzGxtKhIqlvLZMqavxE0lREyVhNbSae0WJkhAeySJxREnABtlYFXxlD95H1msk7yfWzbZftxlD669ZqB08SYAISgAAI2DiflmdCtmhEvpVUvtf+DnsT8tI6OatoTS+lWj65e487Pyrqx7R6J3UVq5xlMH8zJMDH7tv2nFM7fut+DpXQh+ryzAw+5XvOGnLwrFY9hWuxHy0usqJ1n8ZLrIHq4eMefl3pbhiAZAAANBcAAWgAMADd6IK+YYp+TgcS/u2vacVmz1s0xb/ay9Z3Oh6+OzKXk4Gr6ZQXtODxr1swxD51Zes8vq/7Hd0/g2sFaC6idyK5DXSd0clMdhJjKJ0+gr1amby5YK3bVpmRi5XkzG0Merhs6l/d6ce2tD3E8RPazO91bUTe0hrEZyuyGsBLbiuQ1ukVxyEsbINiuwvzKhUXIt7QbFcqIpsjxE2FykUtYUmKTFcZG3uEK4XGk2QZK4mFEQaK5LYWshJGdjTGqmit7C1ohLcZtZVYpDvZkW7k1aAxiA9hEoiROC2jgZmWq2Mo/Wuadm4wbtXhzV36GafekGSsSABCWa2AAhBg4j5aR1FZJaF4Nc68P+ocvX+Vl1nWVor+iGXLniKf855uXlXVj2d73YtmneJjwhhcJDsw8PecHPYzu+7E790PNo+SqEOyhTOGmtpc7CtdPxn1sgiya8J9bIbj1se0ede9AhsTAEwBgAXACGWgcAAEBOi0Q2Rzd8sFbtr0UefV3fF1HzqP1noGir1cLnUnuWGprtxFL3Hn19bE35z9p5fU/PK9Dh8G4uFxDO5yJRJEUxreNLpdFXq5ZnL6KEftt+whXldsNHXbKcz+lUoL8b9hXXdpMk6qmyKdxSIXAltxaxBPYHEchWrFLaDd0VtjuVInaTYmyLItlQqk9/SRuF7iGgMQ2Re4dSAQt4wBjEStsBJWIOJaJq+8VOVjyRVJGTJFMkRY1xqmSK2i9oraIayqgJNWYrbBaUEWRKyyG4cDKwm2suiMvws1G422G2OT+hL8LNS9oqrAgAZLQgAADX1flZdZ19VX0eyWHlYml6n7zkKvykus7RLWwOjlPysVS9S955t7uudnZd2OX+cnP0uFeMeylBHEXOt7rc9fuk6S9GNlHsjFHIX2I0nZNYdTx5dZWyc/GfWQZ607PO+wDBABkAAFC3iABYqIHAaBhECb7R68cqzqXDvdGP3jf8pwNDwsRDpkj0DJ/A0azqfOdCPorP2HAYX9Jp/WR5XP883+vQ4v624sFhpkth3uPaKJCExk6PItmQ46XPE0l9ioU13tLMndsgxHTi4eiEveY9aV2SV7qpS2kbibC4DZpg3tItoVyoVTuO5WmSKhHcTFcLlRFpoGxXBveUgX5iFtC4AwEMQSRJEUNAVSQCQ0CSkthRIyJrYVTWwitcVDISRYyLRFaxS0FibQhL2gltJxWwVicN4BfR+TqX/Vz/CzULYjbpWp1rfqp+o1Asl4BghrpAS9kHEbBIQayp8pLrZ3OGjrYrRWlzxdH+Q4ap48utnoGXU9bSLRCnxeNoeqkeb9uyNn3U6n+cPSeS2v8oVfXY5OlU1k02taPjJcDpO6LLvmnmkj55nX9E2c3Cn4VSotyST/APe0ufSaob2kWyRF7z1/p5xDYecABBwHYQGtGhCKQkwQbxLePYb/AAktXQ7NWt7xFFdlKu/acFg/0mn1ncweroVjfpYr1UZf9xw+C/SYHk8nzzf678Pji/xtkSvciM73HUrXCwk9hJMZN3lrtkUlzxL9EF7yiqW4PZksHzxFT8MCio7iK91bI3HJkJCBsWsRbAqFUtYknsKr2ZK5UJO9xpkNYSZSFgbxbwGmgAAABgMCCJIiNMRJhFCQ0Mje4hMmyLIq8apa2lclZl0ylkVtKhIiyTIy3iUROCuytFsGAXPZRr/upGoe828v0au+VN+tGoDJph2CHYB7CTJgiVrjSANRPx31npWj8O/ac6GU+eOo/wDSPNJeM+s9S0PhfulaFQ/v1P8A6fuPL+3axNN5a+mefS55jiH95I1FL9BxD/aQXokZ2k0++aSZxU8rG1395I19P+zsQ/20PwzNJ9FWC94A94HrvOCEx7kJsBAxBcANaAwGgmNCGt4w29fwdBqz8rFVfRTpr2nGYD9Jj1M7PM1qaB0fpYjEP0UEcblyvifMzysvnm/13z+r/GzQxBc7o4zJRZEFvGTd4aVsnoL9rUfogY82Tw808tpJfNqT9OqUzYVP2i94mxSZF7hGABAxgh9QIZcTQCGA000ySIpDSBKQWBDKSBpACAgADsIGhiVxoaUt6IsfAXmJq8VdRFEt5fNO20qkiGsVshIssQktolxFIsggjEtjGwHs57MJiPqW9KNTa7NljXqYRLjUl6Ea5IWS8Ow4D4CJCUEPgJErbH1Bomle2XnPWdDY37rOhsVwxifpXuPJ4+Mus9c0Gjfux6ILlXcuyUvceU745jO5a2a5hLysVVf25GLRd8urdNeP4ZFmZT18ViZc69R/aZTRdsuqfvl+BmmPdOXZjCY2JHrvNLgJkrCe8DIQxAa+4CYFINLYABwAm5z96mgmXLypYiX3lNfynGZb+kP6p1+lEraHZPD9nVl215f9pyGXfLS6jyZ883+vQv8AX/jYveAh8DuchkkQGiirPy+etTq0nv8AHj5t/o9RKXMwqU3CanF2kndMz4yjWi5QVnxjy/8AAVOvlS1xFYu1bhqCNRqsdmXqmySpu24Ax3HkiSg7GRGm+RNU+guIrE1WNQfIy1SvwJKkVEWMPVJKJkqi1fYNUtm4rSGNq7BpGT3oHT2FSJrGUR6tjIjT2D72Gi2xtUeqZPerq4Kk77haLbH1RqHMyo0nyfYTdCS+bLsDQ2xNTkPUMtUZ28SXYJ0Z28SXYybFysGcSicdl7GzlhpteJP+FlU8NO2yE/4SGkrWtbRapmPDzXzJdg/g89+ow0uViKJbGN1tdkldt8EOrKlSu6lSK6E7vsRgYrFOrHUprUp8uMusW5FSWoYut36peN1CPgxXQUWGgXSR3az4IaW0aRJIehsrDfivqZOyFPZTn1Md7J3utJSV6sFzkj2LQOKfdp0YS+Ypz7O+M8gwq1sVRXOaXpPX+56/882Ty/V4StP7uqzyHpRweJbcpvnUk/Sxw/sxvnXf4Cuq70ovm7lkf7Lh015fhj7zTHyjPLtWOAhXPYeeYXED2iBMEFgA1oBcCkGAAtskBNjpa9XRnKI/sPXWrM5XLl4c30HUaaeDk2VR/u1J9sqr9pzGXb6nUjycPnlejl8cbOGkRRNHdHHQMQFElHeTTcWmm0+aIR2MkMqyoY2pHx406n1o7e1Fv5R/utHtl7zBAAz1mUk/0bD/AGveDzSo3sw2FX+GXvMAA0NtjHNKiX6Phf4H7w/KtZP5HCr/AIX/AJNewW8chbbL8rYjhTw3/wBKGs3xPCOGX/Aj7jWjRRNj+V8V+wXVRh7g/K2Lskp011UYe416JJJj3UVmvNcbwqxXVTh7g/KuN/XvzRj7jDsFh7pfDO/KuO/2ma6re4X5Txr/APlVe0w9UaWwN0mT+UMY9+KrfxsPhuKf/wAmt/GzHsNIW6XwuWLxP+01v42N4rEPfXrfxsoGILHXrfrqv8bI9+qvfVqfxsiAgJVamr8pP+JmPOc2/Hl2sukrmPUVpE1eCqUm3e77SLbZKSIkNogxJE9UEg0raKQ9UkkNIrRbCRNIErEitJtRsQrbKNT6rLWirEbMPU+qycu1GPeNTlyvj8MudWPrR6/3PUn3WIz/AFWU4mf3M/eeR5THWzTBrnWh60er9zuT/wDyNmc/1WRYp/cP3nkR6ccAnfD078vYXPZllDprVH6IFMlq0Ka6PYXSf9XYZftKj/Ca4ecRl41jSESE0es88hgJgZ8AYLcJi2SwdwCxST4jh48esiSh48esYZ2nOzLsqjx+CYf8DftOZy7xanmOl0/2Uctjyw2HX3EPec1l/iz60eRxf2PR5PBmIkRW8kjvcdMAQxpFyaILaySQ4SQAg4jAAASEVMACxQCJEUSRRGiyJBE0NFMaEhgkErCRJIadlYLEkh2EW0QsStsBIBsrDsNBYRbRa2GNUXhMypGPU3k1phVEltIapa1tBohtKr1R22ErDsVBtCw7EkgsUW0USC20YAijF/o1X6rL3sMbG/otTqM+S/jVYeUYeQq+dYFfto+s9Q7nUl/TLSWq/maPYp/cr3nmOjyvnmB/ex9Z6R3Pnq57pnPyNHq67YQR5M7PTcRVvqQXQXS/s/CfWqP0oprfN6i2s7YPBLoqP7b9xtx+cRn41S2JvkFwPV288g6xiAyC4MQgvGICkgcfGQmHBvofqAM/ujPVr4Sn5NKiuyhTRzeXrwJdZv8AukS/rnU4RSXZTgvYaLL18TLrPJ4PN38viyUSRFEkd7kMaEiSW0C0aVyVto4osjEVqpigo7AUWXqN0NQa4E+pUwUathWL3BicSpkVxU2AnqkWaSsbNAYrEkUmmiS3EVvJpFRFNDSGlsJJFSItJIkkNLaOw9J2VhE7CsTRshgCEDCw1vGhJVzWwokrmTNOxVq7SavGqnESgX6oaotK9ShwI6pe4kHEapkhbYRsWauwTGcqAhsAUTVzGx+zCVOr2mUYuY/olTzesz5PGr4/KMXRtXz3BfvEei6AvVxWn9R/NyOpHt1EeeaMq+eYV8m36Geh6FWjh+6RU8nKlDtqQR5Uem4nEPwiyp+jYP8Ady/HIqxD8NllSVqWDX7J/jka8XnGfJ41XbYAXBM9VwBoBsVwCLFxHxEI19gC4MpIGldSXNP1CRZRjrVYx5uwr2E7re6Vs0irrlUmux29hpMB+j+dm77pclLSTE2/XVv+ZI0mB+QXWzy+Dzd/N4skYkNHc5EoosSIwLYK5FqsYlCO4yKdJydkrtipQ4HY6NZJ31KpUW05eo58eHH1V29N0+XNl6Y02CybEV0vBsjPejVTVvd36j0PB5fTpRVorsMz4NBprVVjw8/5XO34e9h/E8cn5PHsXlNeg29XWijXzp2e49ix2VU6tN2jtOA0gyp4ecpRVuaPQ6P+QnNfTl3ed1v8deGerHs5aUStoypxKJKx7GNeJnFVhpD4jibRzURLEriSOl0YyzD95qZpmtlg6Piwav3yXVxXRxfnLkRWNlWj2Mx1NVtVUaD2qdT5y6FvfXu6S3E5ZgMNLVljdaS37Yr0K4s6z/E5lUkot0cNuVOL3rhrPj6jT7zSM62TwFGa/N66k+mz9Ri18PUoySqRtfc+DKItxleLafNG2wmKWIg8PibPW3Pn/wCQ7prUuJFoysTRdCrKEtttz5ookuRNglVtDS2kkuY0tpFPYSJWJRW0mo7RaRclUo7NxmYXKq+JtaOqnxZtciyl4maqVI3XBHaYbBQpRSUSMrpzcnUen4jiY6Nz1dsn5kYmKyOtSV4vW6Gj0yNJcl2EKuDp1VtSuT6mc6nL7eP1aMoTammmuZS42Z3ekeSpQlOEbNcTiq0HGVnvW8uXbt4uWZxjSRWy2RXJD26YgwBoQLJmJmT/ADSfWjKbMPMv0SXWjLl8K14vKIaM/wBs0XyUn9lnf6IvVyXumT/ulKHbiIo4HRj+14fUn+FndaLu2ivdJqcJfBoduJXuPLj0nG1/H7SyqvBwv7n+aRCqnKVoq7M3M6lOVbD0qUFFYfDQoyafjSS8J9rfYa8PnGfJ41hAAHquE2yLBgIIjYWADXDEBTM7mVlke+ZjhIeVWhHtkjENjo/HXz7LY88VRX24k5fGNVj3jXae1O+aQ4l86lR9tSRr8EvzePnLtK598zecuav2yb9pDCK2Gh1Hm9P51283itJRRFbycd52uRZFF9NXaKoGRSW0zybYNpkuH7/i4Ra2Jnq+T4WNHDRsrOx5zolBSxe09WwsV3uO7cfM/wAty31zF9R/D8U9FyXU4bC5Q2DhHcXqJ4lye56WNUp7DmtJcHGdFysjrai2Giz1J4Z3Onps7M5Y5eowlwsryDGUlTrTjyZgzVmbfNo2xdTrNVVPtuG7xlfDc8kysUNeEC3jGkdccOSyjTdWpGnHfJpLzm90ixkXDD4DDu2Hw8VsXGX/AL62azKlfG0+ht+gWJ24mq35TNpPhjaqRKwJbCVhotJIktj3kkh22jTa2OLSr5fSr/OTtL/3r9Zq5xsbXDq+U177k9najXTQrE7+VI4odtpNIzqrTijLwFB1sRCFt72mMltNzo5TU8dG/AVY8mWsbXa5ZhI0cPFJbbGxithCirRSMiMbowyebLuoxiS1S1QJapDSRhY3DxrYaSaT2HlmkOG+D4ySWxM9dmvBkug8z00SWJjbmy8K36fLWenJ1FYplvLqm9FFRo0erirYgkyIm0NmHmX6K+tGVcxMyf5t/iRly38K14p+cPRf+1Y/u5/hO50a2aA90Cp5WLwkPvm/YcVoir5s78KU/Udpo5s7mGmk/KzPBx+3NnmR6Dknsk2t5BvwvMyTe0i/GfUb8PnGXJ40hsQmz03EYMQWAABgAWiGBSAbXRRa2k2Up/7XSfZJM1Rt9Ev9JcufKrrdib9hHJ4VeHlHMaQy1sxb5wi/QWYb9Gp9Rj52749/Uh+FGRhtlCn9U87pvKuzn7RZFcSyO8iiSVztcm1sDIpbzHjsL6bM8muFdFoxWVPFpN2ues4KalRjJcUeKYGq6NWE1wZ6bo9mkK1CMGz53+W4LdZx9L/EdRJPRXW02XpqxgU6i1U7liq7DwPTt9B6l1aWxnP6QV4ww0rvabLF4mNKDcmcHpPmiqXhB7z0Oi6fLkzmnndb1E48La5XHVO+V5y5s11Uyq8t5izZ9lxY6j4nmz3dqwQb2SijqjiyrKyx6uNo34yt27CzGU3DFVE1xuY0NjutjRvMVQ+H4KGLoq9SKtUivT7zXFjlWnSJxQKJNbhotCsHQSSNlkeVTzLFqLTVCDvUn0cuthUz5q2pReF0fg57JV5JpdG/2LtNLNm60jx8MZjNShb4PRWpC2583/7wSNJIVH2iiaEkMzOprejb6P1VTxsU+Jpi/D1XSqRmntTFWeePqmnq1GSlTi1yMmG40WSY6GIw8du2xuYSMco8ufjdMpMk3sKNYjKps3memuyxNVQpye7YeX6UYiNbGNJ3sdlpDmMaFGS1tyPM8XWdWrOb4s0xmnV0uG76mJVe0om9pbJ8yiQ3q4RFsi3wG9hC4NZA2YeZP4hfWMsw8zfxUesy5r+Fa8XnGXocr5rP91L2HY5A7dyHSaX6zOsJHsjUZx+h39o1nyov1o67JtncYzOX6zP6C7KU2ebHe5K4Le+oHsYm9r6jo4POMuXxosJjuI9JxALiC4jSEK4XDZaXgIZaAbfRT+3sPLyYVpdlGbNQbfRf+1JS8nC4l/cVDPl8K04/OORzd3zCouVl6EZlFfFQ+qjCzX+0cR9doz4q0ILoRwdL3rq5+0TRLiRW4kjtjkWR2l0GUxZOLJsVjWZSluNrluYTwtRNN2NJTlZl8ZmHJxzOarp4+W4XcegYLSRaqUpGdPSSGrskjzeM+TJqr0nn3+L4srt6U/leWTTqc20gnXjqwkc3XrOpJyk22USqXZW53O/g6bDimsY87qOqz5bvKicilu5KTIbztxjzs8ti1ycVYUUTsaRhacTY5XjamCra8PCg9k4N7JL3mAiUd5cZ10zwGBzX4zA1lSrPa6ct/Z7imWj2Ni/9W1z1jSRe4y4Y3ExjqxxFZLkpsraLr7bWlkkaPh4/EQp01vSdr+dk8yziCwfwHLId6w26ckrOfR1elmjnUlN605Sk+bdyFwtLf6DK5EmK3MilERg0BKg3YFIi2QciT1ttsszCphJ3i3q8jrcBn9KpBa8rM8+VSyF3xramyawz6eZ3b1H8s0NV+Eu01eYaRUqUXqyu+g4F4ifly7SFSq3tuTqFj0c381nZtmdXGTbm/B5GqnPYwnMpnIHdx8cxmoJspbsScrlcmJ04wpO5EGAVZXMLMn4EF0mYYWZPwYdbMebwrXi8o2GiGzF4p8qP8yOuy3we4g3+s0gj6KEvecjokvDxz5UfajsKC1O4bl/08+qPsoHBHa4+T2kXvfUhSY187zG/B5xjy+IEMD0XIBcSQgCI7AwQgvAANGYNvo1sxWKlywWJf3TXtNQbbR/Y8xlywVX0uC9plz/11rxeccfmDvj8Q/pv1myW5dRqsVtxlXpm/WbZHF0v26Oo+jJIRKJ2RypLYTgyAJj0S+L2k1Ioi9pPWF6T9S9S6yamY+tsJp7AmJXNY5CuQuMuYs8szY0hImkXIytNIaQIkkWztNEkCRJIaLUkSuJIaQIpjCww0SImiYgCIiRFk01ct5CTJyKZS2kVpjA5EJSIt7SEpEVrMUnKxFy2EJS2FbZLSYrHPYVye0TkQcgXMTbINhcjcNrkDBsTYmJUBhZj8zzmZcwsw3w85jz+Fa8Xk2mieynmL5UfedbUer3Ecgj5ec4mXZSijkNGXq4TM3+x9kjrsZ4PcZ0UXlZljZdkYI4Y7HGN7SUfnEHvZOO5nRwecYcviaAEB6DkDEDYAYuAgFs9MgAA0ZA2uR/JZm/7pbtrUkao22T7MFmkv2NNdtaHuMOo/rrXh844urtxU+mb9ZuDTLbiF0y9pujl6XtW/UfRr0EkRRJHZHKBiJIojiSIpkkGk1JEkyCJxGmpIkhIaKRUkTjuIomkNFSRJIUUTRTO04k0hRVixDRaSQ0A0NNOwiTEBDgRY2DEEWQkyTZVImrkQnIpkTk9pVJkVvjEWVSZKb2lUnsIrXGCTK2yTZBslrCYmFxNiqpARC4r7QVoxMTe0TYtnozBzB+FBdBmcTCx/jx6jHnv4NeKfk2+jkf6rzWX7O32ZHXZt4Pci0Kj5WJx0/TBHJ5Bs0fzaXRb7Mjqc+er3NNBafOONn21Yr2HFHU41rwiUPFYnvJRex9Z09P5sObxAMZFnfXIAYWELagAAIMhAAGrIG2yvZlGayfKjH7y/sNSbXBbNHc0l+0oL/mP2HP1P9dbcHnHF0duIh9ZG6SNPhFfE019I3HE5+l7Vr1HeJJDEiR1uYDW4ENItJxGhEkCaaJIiSiwTU1uJIitxJFIqcScd5FElvKiKsRJEUTsUzqSJojFE7AzoAAGRgAPYAJsjJjbIyZJxFuxVJkpMpk7smtcYjNoqmyU2UydzOtsYUitkm9hW2TW0KRAbZFirSBsiwYmyVSEIbEJQuJsCLYCQzCxzvUj1GZcwsZ8quox57+DXin5N3kuzRnNHzkl9lnTaTeDoLoHH+5YqXbXfuOZyt20Wx/TP2L3nUaXeDoloHD/AHXVl24iZxx0OQauwjsv1gNbn1nT0/mx5vEgYcQZ3VykAxCMhgDA19wvtEh2NGQNvh3bRXMnzxFJdlOqzUG0UtTRHG/SxUfRSn7zn6r+tt0/m5DBfpVPrNuanAq+Kh5/UbZGXS+NX1HkauTEhnVpzmiV0R4DW0qJMYDBNCJq5BE0Camia3EEWLaUipRJpEUWIuM6lFE0RSJopnUlvHwEhgg0NEQuBJXIykDZBvaByHcjJik9hVORFq5BJlMnYcpFUpEWtsYjKRW2ObK2zO1vjBJlbYSkQbFtpIbZFgyLFVSBsiyTIsSoAbIibErQuJgxCMGHi/lfMZhhYv5bzGPP4tePu3eAdtFMX0zf8p1OmztkGhEPJyVPtrVGcphnbRPEdNR+uJ1GnbtgNEYeTkdH0zmzkjZydySfg+crt0koeKjq6fyYc3ikJgB2uYCGAjIGAXA1yQ0IZoyFzY4rZofU+lip+inH3muNjj2o6G0/pYmt+Gkjm6vwb9P5OWy79Kj1P1G1NVl36Supm0vtM+l8D5/JNbhkRJnUwTBMQyoSSZJEIk1uBNSRKNyKJLoGiponEgiaHEVYixFaLEXGVTRNMqRNFIqdx3IXC4k6SbFcTdkRbDZ6SbISYnIhJk2rmJyZXJilLaVyZNrTHEpPaVykEntK5Mzta4wpMg3sG9xWya1kDZFjZBiXILhcHsI8RVQZEYnvFswRZLhsIveCoQAAjHEwsU/jX1GaYOJ+VZh1Hi04u7c0tmiNXpqv1xOp7oK1Z6OQ8nJML6dZ+05mKX9DpPj332o6jumx1czyaHGOTYNfYuc0buR2WGl4KIE09iOrpvJz8/YADEdlcwABXEegxA2HEDZQmK4GjIGbm7tolhVzrVn/AMtewwjMz1W0WwHTKq/tpew5erv4Ojp/JzmXfLv6rNka7LvlpfVNhEjp/A+byTAEB0MEkySK07E0ypSSW8miCJJlJqaJorvsJx3jZ1NFkbFaJJjiKtJplSewkncraLFiZLWKgvYe06Wp8wuV3C4bL0pyZBsHLYQcibVSG2QlLaJsrlIVq5EnIrkyLkQciLWkxOTK2xtkGyWkhyfIg2DZFk2rkDIsb3EGxLkDdxBwBCMEWJu4hKkO4gANmABkRA77TCxHysjLZh1/lZGHUeLXj7t9LZodHpq+3/wdV3VVbSTCQXzMrwUfuUcpX2aI4dc6q9cjqu6wv8sqkeEMHhI/cROaNnG8yS3ILbR8F1HV03lXPz9oQAB2OcmIkLiIyAOIdQBewAEaMwZmkTitHMtjGalJQk5LyW6stnYkzDMrSdRhkuWais50FKe3e++VF6kjl6vxjfp+9aHLvlJdRnmvwHjT6jOiyeDwh8vkmmO5EDdjpMFvIoY4WliJrcVImmXE2LEySZUiSY9psWpkylMldj2ixbckmVJkk9g9psW3C5Xcdw2nSetYLldxawtj0rG9hFyIORCUhWqmKTkQk9onKxByJq5ibZCTE2RbJaSBsVwIti2qQhBci0Jejb2iEAjLeJuwMQKkJ7QABGAFcGIBiYXEBhmFW+Ul1mZvMOr8pLrOfqO0a8fd0GLVtFsAvKqL1zOo7rL/AMu8wXk08PHsowOZxivo/lUec4+uR0ndV/0/zlcp012UoHO1+nIMd9i6htC4LqOrpu9c/N2gYhN2QHWwMjxHdi4gDvtFuGHENhfYBJjZozNby/Slr8k5Sl/syf3lUoTLdJfCyfKZcqFuyrUOTq/GOjp+9aTAb5manYwcC/Cn1GYncng8IfL5J3HcgSTsbs9JIkmQTGhpqZJPYVokitpTRJMih3GmxNMkmVXGpD2mxdcL7CtMaYbTpZcakVXDWDY0s1iLkQcthHWDZzFNsi5EWxXJ2rRsTYnIi2G1SGRbBuwmybTkDIg2REuQN7AE2AjAm9gMVwOExAAlATBgAIAYhGAEwQGZg1PlJdZnGDPx5dZz9R2jTjdTWhfLcih5VSn637zed1CcZd0HP9u7E6vZCKNTB97jkcGr99lCC6G2veZel8XgNKs2wdaSqVcPiZ0pTjtUmrK+3aYSNN/Dn7oi/YZjxELeK+wxJO8mzq6ed2HN9EJgI6YwG0AYDMIfHYGwBEuT2j3kUSNUCxk5wu+6MYKS30alWk+2M1+NmNwMqPx2UY3D79WUKy9MH+KJzdVjvDbXgv5OdwbtUa5ozLmvoy1asX0meYcF/HTblnztJPsJEENOx0MrE09pIhwGmVKmpp7SSZWmNPYPabFtwuQuFw2nSzWGnzK7juPY0ndDvZFY7sNlpZfZvC5XcLhstJ3E2RbuK4bPRtiuK4ri2ejFcGxCPQYrg2Rb4iVo2RbC4lvEcg4gwuRbA9BsQACgACEAAhAYABXAwAAABgy8Z9ZmydkYW9nN1H0143a4Wn37ONFKG/WxNFW88C3T6pGrpzpFUW6WY17fxtewv0cpqp3QtEqMvFhiKU5dUZK/4Tms3x/wzNsbiL379iKlW/1pN+0xjSovcyPAp77saLzr6f7c3N9EAmDZ0MRewrj3oAMCt0jFcAvC4DTNGYMrLqkIYymqz1aNVOjUfKMla/mdn5jFE7STT3PYLPH1Y2HjfTdtTmFCWHxlWlUWrKMmmuTvt9JfQnr00+O5mZm9L4ThaeMTbqR+KrLlJLY/8SV+tM1NCp3ue3xXvPM48vby1XdlPVNxnAK6e1Bc7NufSaY0QHceyTW0ZBEkwLSaY7lYxp0ncdyF2F9oDSdwbI3C4y0lcExXC4DRhcjcLgNG2JsTYg2ekmyL3ibC4j0YmRuDYj0GxXEAGdxAK4jgABXGYBuwIGAHAQMQjMQAIAQAAQqu1NshgKXfsbQp8JTSfVcWIlsUfOZuj1LXx2u9kYLfyvs978xyc13lpthPh0WX46OE0tqY9u3wLB1KkfrOm9X0zRxam0Zs8RPFYnFOC+Xld9Eb3t6il4aS4GUlqrSw8nKtBdJsTEw1Fwq6z5GUd3TzWPy5uW7oYW2C2j4G7McBAFwAuIQXEemQAhmrIwFcLgE4VVRcpTg6lGcdStTT2yjzXSt6NVmODeErJKSqUZrWpVVunHn181wZs7kVONOEqdam6uDk9aUF41N+VD3cTj6jh3+eLp4eTX41qaNZw2PbEyoTjNXi7ksblc6dNYjCzWIwknaNWC3dDXB9D81zXO8Xtumjmw5bj8VtlhK2NxmDGtNfOv1kliZcUmbTnx+2ft1mDTMRYp8YrtH8K+j6S/ew/Ze3ky0xpmIsVHjFkliofSHOXD9pvHf0ymxmMsVT5vsJfCaflegc5Mf2n0ZfpeBT3+m/noaqw4Tj2leufsvTVoENdPdJdpJMey0YCfQJsBo7g5EVuEwPR3EAhGYgADACuFwAuIGxAZ3EIYGAC4ACFce4VxAxNi3hcDFwbSV2LciirU1ti3GeecxiscdoSetJs2kX8CyqT3Va3grzrb6PxGHl+H7/AIhJ21Y7Xfd5+g2uT5dU0kz+jhKUnDDrwqlRr5OmtspP/wB3tI4/mtezNyDJprKljKkWnXbVO/krj536jLeVuUrap2uNjQk408PBQoU4qnTh5MVsRg5jVo5bldbFTs5xWrTXlTe73+Y6ccNRncnAY2MYYqpCFrQer51vMe4Ntttu7e1vmRbOnH4mmF+bsx32Ebg2VstHwAV0DsGwGG8AEa4EwsgsrmnyzO4XFYLbBbpHcVyLRGSlwYraqRbh6tXCVnVwlTvU2rSjvjNcpLc0ZcsRleMVsdhpYOr5dFa1N/4W7rzPzGrlr8CqffXuscvLhjl86dGGVnxttJZHhau3C5hhpJ7lKbg/tK3pIPRjGyV6WpUX0KtOXqkadxqp7FZ9AKddcZes5bjY2ljZVdHMwpW18PWV916UtvoKZ5Hj4K8sPUS6acl7DGjisRDdJ9hbHNcdB+Dia0eqbXtFo0J5diYO0oJdbsVPC1U9sV5pI2FPSLNYWtjsTbk6sveWPSbM34+IlP6yUvWgDVfBq3CnJ9W0Tw9Zf6qf8LNr/SHEvx6eGn9bD03/ACj/AC6342Ewb/4EV6rAGndOa3wkvMRs1vRulnVJ+NgMN5lNeqRL8rYOXj4GK+rVmvW2Gg0Q7vmbz4dlkn4WDqrqre+LGq+TSe2jio9U4S/lQaDRqUlub7R98n5Uu03mrkk/FrYiH1qMJeqSJrBZPOOzHyT6cO16pD+SaFVqi+fIff6nlG5/JeXSfgZlQ/xQqR9jG8kwzXgZjg3/AMSS9cA9WX7Go0yxFRcV2D+Ez5R7DcLR/WXgYrCS6sTD2tEZaOYn5rhL6tWnL1SH68/2Xpn6ar4VLyUHwl+SbN6N4/hRqPqjf1XKp5Bj4b8PWXXSmvYP3c/2PRP0wliecfSP4RHimWVMrxNPx4W67r1lUsHVXkfxofvZl6MT7/Hkx9+j0lbwlfhC/U0xPDV1/qp9g/fyHoi5VYeUPvkPKRjOlUW+nNeYi4yW9NeYfv5fovbjL14+Uh6y4NGCA/8Aov6HtxmsDDuFx/8AR/4PbZbaXFEHViunqMYnGnOW1Rdub2Im81vY5hBUm5Po5DoUamIrRpUYSnUk7KMVtZtcLklR041sZKOHoPapVLrW+qt8vNs6SWJxdDC0J0MBB04TVqlSXylRcnyj0LztmXzl81W5EO9KnCOBwXx+IqtRqSht1n5MehcXx6kdTlmIw+Q4CeEw8o1MRVaeJrR3Sa3RT8lel7eRxdHGvDwl3latWSs58UuS5FaxNRve7l42RNlrvYZzHfOSUeL5GgzvNZ5jWik2qFPxI+tmpUpuPhyb6AudOG+9Y5f+JtiEFzTadHcBcAAGArgw2EriFfYFw2GQMARqyAAND0EWDRJiFoI2E4k+INC0e1er0A4ImFg9MG6qcEDprki2wWF6Ifqqh0U+CE6EeSMi20LC9E/R+usX4PDyRPDR5GXYVhe1j+j9ysN4aHSJ4WPNmbqhqi9jH9H7uTBeF5Nkfgr5mx1RaqF/z4/o/drXPCz5i+DzNlqi1Sb02J+9WsdCaH3uqt1+02WoLUJvTQ/erXWrLyha1VeUbLUXIWoL/m/9HvNeqtWPFrzFsMfiqfi1Zx6pNGV3tC70uQv+e/tXvQoZ5mMN2Lrpcu+S95ctIsxW/E1JfWlresp7zF70ReHjyQv+fL9n7sZD0gxUvHVKX1qMH/KEc8fz8JhJddCHsSMV4ePIXwaPIn2Mj92M5Z1RfjYDDeaMl6pFizfAyXh4GK+rVqL2s1nwWPSJ4VX2NivBmfuYtosflU/Hw1eP1a1/XFk41Mlm9qxUfPTf8qNN8G6RPCvgyfZy/Q9cbt08le6pXX/Cg/ahqlkae2pipdVOmvazRfBpc0J4efQL28v0frn7dB8IyWir0sNXqS/aVoxXZGN/SY1XOKdNv4LSo0XzpwvL+KV36TT94nyQnQnyD0ZT6G5ftfiMdVrTcm25PfKTu35zFetN8WyfeZ+SChUW64vTle43Po4UW/G2IvhCMVsXnK4qouZYtfkb4YyfSMt37TTBEUpcUTSfI1jMMEOzGosrVIgJar5Bqsei2iBJxBINDaA0OwWDQ2yBreAG32yoYIAK+hQHEAEQQAAAmNAAfYAAAwTJW2AAgTBbwAJ3B2FxQAMGxAAAg4AAA+CEt4AI4BcQARmR4gAgLDYAARGABATFbawARmDSAAImgSQAIwkgaQAAFthC20AFTg4jQASaUdwABUKmC3gBX0RvcLmAACe4QAIECAAN/9k=" alt="Smartphone realista com a tela escura em tons de azul" className="h-full w-full object-cover" />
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