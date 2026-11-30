'use strict';

/** Programación Dinámica — Longest Common Subsequence (LCS):
 * Encuentra la subsecuencia común más larga respetando el orden relativo de los tokens.
 * Complejidad temporal y espacial: O(n * m) para reconstrucción exacta.
 * Se cede periódicamente el control para mantener la interfaz fluida.
 */
async function dpLcsMatch(tokensA, tokensB, { signal } = {}) {
  for (const tokens of [tokensA, tokensB]) {
    if (!Array.isArray(tokens) || tokens.length > 2000) {
      throw new Error('Cada programa admite hasta 2,000 tokens para Programación Dinámica (LCS).');
    }
    if (tokens.some(t => typeof t !== 'string' || !t || t.length > 128)) {
      throw new Error('Los tokens deben ser cadenas de entre 1 y 128 caracteres.');
    }
  }

  const checkCancelled = () => {
    if (signal && signal.aborted) {
      const error = new Error('Análisis cancelado.');
      error.name = 'AbortError';
      throw error;
    }
  };

  checkCancelled();
  const t0 = performance.now();
  const n = tokensA.length;
  const m = tokensB.length;
  const cols = m + 1;

  if (n === 0 || m === 0) {
    return {
      lcs_length: 0,
      similarity: 0,
      a_indices: [],
      b_indices: [],
      cells: 0,
      time_ms: 0
    };
  }

  // Tabla plana (n + 1) x (m + 1) en Uint16Array (máx. ~8 MB para 2,000 x 2,000)
  const dp = new Uint16Array((n + 1) * cols);
  let cells = 0;
  let lastYield = 0;

  for (let i = 1; i <= n; i++) {
    if (cells - lastYield >= 80000) {
      await new Promise(resolve => setTimeout(resolve, 0));
      checkCancelled();
      lastYield = cells;
    }
    const rowOffset = i * cols;
    const prevRowOffset = (i - 1) * cols;
    const tokA = tokensA[i - 1];

    for (let j = 1; j <= m; j++) {
      cells++;
      if (tokA === tokensB[j - 1]) {
        dp[rowOffset + j] = dp[prevRowOffset + j - 1] + 1;
      } else {
        const up = dp[prevRowOffset + j];
        const left = dp[rowOffset + j - 1];
        dp[rowOffset + j] = up >= left ? up : left;
      }
    }
  }

  checkCancelled();

  // Reconstrucción (backtracking) de los índices emparejados
  const aIndices = [];
  const bIndices = [];
  let i = n;
  let j = m;

  while (i > 0 && j > 0) {
    if (tokensA[i - 1] === tokensB[j - 1]) {
      aIndices.push(i - 1);
      bIndices.push(j - 1);
      i--;
      j--;
    } else if (dp[(i - 1) * cols + j] >= dp[i * cols + (j - 1)]) {
      i--;
    } else {
      j--;
    }
  }

  aIndices.reverse();
  bIndices.reverse();

  const lcsLength = dp[n * cols + m];
  const similarity = Math.round((2000 * lcsLength) / (n + m)) / 10;
  const timeMs = Math.round((performance.now() - t0) * 10) / 10;

  return {
    lcs_length: lcsLength,
    similarity,
    a_indices: aIndices,
    b_indices: bIndices,
    cells,
    time_ms: timeMs
  };
}

// Permite probar el mismo archivo con Node sin dependencias ni compilación.
if (typeof module !== 'undefined' && module.exports) module.exports = { dpLcsMatch };
