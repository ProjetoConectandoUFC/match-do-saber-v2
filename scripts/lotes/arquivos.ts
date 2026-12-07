// Leitura e gravação dos arquivos usados pelos comandos de lote (`importar.ts`, `aplicar.ts`).
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { decodificar, escreverCsv, lerCsv } from '../../src/core/csv';
import type { NoticiaBanco } from '../../src/core/types';
import type { Revisao } from './lotes';

export const BANCO_PADRAO = 'conteudo/noticias.csv';

export const lerBanco = (arquivo: string): NoticiaBanco[] => lerCsv(decodificar(readFileSync(arquivo)));
export const gravarBanco = (arquivo: string, banco: readonly NoticiaBanco[]) => writeFileSync(arquivo, escreverCsv(banco));
export const lerJson = <T>(arquivo: string): T => JSON.parse(readFileSync(arquivo, 'utf8').replace(/^﻿/, '')) as T;

/**
 * Decisões da página de revisão: um JSON `{ id: revisão }` ou a pasta que o Claude baixa da página
 * (um `<id>.json` por notícia).
 */
export function lerRevisoes(caminho: string): Record<string, Revisao> {
  if (!statSync(caminho).isDirectory()) return lerJson(caminho);
  const revisoes: Record<string, Revisao> = {};
  for (const f of readdirSync(caminho).filter((f) => f.endsWith('.json'))) {
    revisoes[path.basename(f, '.json')] = lerJson(path.join(caminho, f));
  }
  return revisoes;
}

/** `--nome valor` da linha de comando. */
export function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(`--${nome}`);
  return i >= 0 ? args[i + 1] : undefined;
}
