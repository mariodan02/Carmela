// TEAM 3 — Rapporto leggibile del corpus (api/_data/corpus.md). Funzione pura.
//
// Serve al tracing: ogni chunk compare per intero con il suo id, lo stesso che il
// retrieval restituirà. Committato accanto a corpus.js, la differenza tra due
// commit mostra esattamente cosa è entrato o uscito dal corpus.

const citazione = (testo) => testo.split('\n').map((riga) => `> ${riga}`).join('\n');
const cella = (testo) => String(testo ?? '—').replaceAll('|', '\\|');

export function corpusInMarkdown(corpus, fonti) {
  const perFonte = new Map(fonti.map((f) => [f.id, []]));
  for (const c of corpus.chunks) perFonte.get(c.fonte)?.push(c);

  const righe = [
    '# Corpus di Carmelina',
    '',
    `Generato il ${corpus.generato_il} da \`scripts/ingest/ingest.js\`: ${corpus.chunks.length} chunk da ${fonti.length} fonti. Non modificare a mano: rilancia l'ingestion.`,
    '',
    corpus.embedding ? `Ricerca ibrida: vettori calcolati con \`${corpus.embedding.modello}\` (${corpus.embedding.dimensione} dimensioni).` : 'Ricerca solo lessicale: nessun vettore calcolato.',
    '',
    '## Avvisi dell\'ultima ingestion',
    '',
    ...(corpus.avvisi?.length ? corpus.avvisi.map((a) => `- **${a.fonte}**: ${a.testo}`) : ['Nessuno.']),
    '',
    '## Fonti',
    '',
    '| id | titolo | pagine | chunk | aggiornato il | verificato il |',
    '|---|---|---|---|---|---|',
  ];
  for (const f of fonti) {
    const chunk = perFonte.get(f.id);
    const pagine = new Set(chunk.map((c) => c.url)).size;
    righe.push(`| \`${f.id}\` | [${cella(f.titolo)}](${f.url ?? `https://www.normattiva.it/uri-res/N2Ls?${f.urn}`}) | ${pagine} | ${chunk.length} | ${cella(chunk[0]?.aggiornato_il)} | ${f.verificato_il} |`);
  }
  for (const f of fonti) {
    righe.push('', `## ${f.titolo}`, '');
    for (const c of perFonte.get(f.id)) {
      righe.push(
        `### \`${c.id}\``,
        '',
        `**${c.title}**  `,
        `[${c.url}](${c.url}) · ${c.text.length} caratteri${c.aggiornato_il ? ` · aggiornato il ${c.aggiornato_il}` : ''}`,
        '',
        citazione(c.text),
        '',
      );
    }
  }
  return righe.join('\n').trimEnd() + '\n';
}
