#!/usr/bin/env node
// Busca as avaliações reais do perfil da ArrumaFone no Google Maps e gera
// src/data/google-reviews.json para o site.
//
// Uso:
//   GOOGLE_PLACES_API_KEY=... node scripts/update-reviews.mjs
//
// A chave vem do Google Cloud (Places API (New)). Sem a chave, o script falha
// com instruções. Regras aplicadas automaticamente:
//   - no máximo 3 avaliações, as mais recentes primeiro;
//   - nome do autor reduzido a primeiro + último nome (privacidade);
//   - rodaízio: avaliação nova entra, a mais velha sai.

import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PLACE_ID = "ChIJX7J6abtXzpQRYMFx5xrklP4";
const MAX_REVIEWS = 3;

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(packageDir, "src", "data");
const outFile = path.join(outDir, "google-reviews.json");

const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
if (!apiKey) {
  console.error(
    "GOOGLE_PLACES_API_KEY não definida.\n" +
      "1. Crie uma chave da Places API (New) no Google Cloud.\n" +
      "2. Rode: GOOGLE_PLACES_API_KEY=sua_chave node scripts/update-reviews.mjs",
  );
  process.exit(1);
}

const response = await fetch(`https://places.googleapis.com/v1/places/${PLACE_ID}`, {
  method: "GET",
  headers: {
    "X-Goog-Api-Key": apiKey,
    "X-Goog-FieldMask": "rating,userRatingCount,reviews",
  },
});

if (!response.ok) {
  console.error(`Places API respondeu ${response.status}: ${await response.text()}`);
  process.exit(1);
}

const place = await response.json();

// Nome completo -> primeiro + último nome (regra de privacidade do site).
function anonymizeName(name) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 2) return parts.join(" ");
  return `${parts[0]} ${parts[parts.length - 1]}`;
}

const reviews = (place.reviews || [])
  .sort((a, b) => (b.publishTime || "").localeCompare(a.publishTime || ""))
  .slice(0, MAX_REVIEWS)
  .map((review) => ({
    name: anonymizeName(review.authorAttribution?.displayName),
    text: (review.text?.text || "").trim(),
    when: review.relativePublishTimeDescription || review.publishTime || "",
    rating: review.rating || 5,
    reply: review.reviewReply?.text?.trim() || null,
  }));

const data = {
  rating: place.rating ?? null,
  reviewCount: place.userRatingCount ?? null,
  updatedAt: new Date().toISOString(),
  reviews,
};

await mkdir(outDir, { recursive: true });
await writeFile(outFile, JSON.stringify(data, null, 2) + "\n");

console.log(`Gerado ${path.relative(packageDir, outFile)}`);
console.log(`Nota ${data.rating} (${data.reviewCount} avaliações). Rodízio no site (máx. ${MAX_REVIEWS}):`);
for (const review of reviews) {
  console.log(`- ${review.name} (${review.when}): ${review.text.slice(0, 80)}...`);
}
