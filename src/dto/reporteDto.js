export function crearFiltrosReporteDto({ desde, hasta } = {}) {
  return Object.fromEntries(
    Object.entries({ desde, hasta }).filter(([, valor]) => Boolean(valor)),
  );
}
