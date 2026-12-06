/**
 * Wraps or sanitizes an SVG markup string for standalone file download without script tags.
 */
export function prepareExportableSvg(svgMarkup: string, backgroundColor = '#07111f'): string {
  const trimmed = svgMarkup.trim();
  const withoutScripts = trimmed.replace(/<script[\s\S]*?<\/script>/gi, '');

  const withXmlns = /xmlns=/.test(withoutScripts)
    ? withoutScripts
    : withoutScripts.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');

  if (/data-toan1-bg="true"/.test(withXmlns)) {
    return withXmlns;
  }

  return withXmlns.replace(
    /(<svg[^>]*>)/i,
    `$1<rect data-toan1-bg="true" width="100%" height="100%" fill="${backgroundColor}"/>`,
  );
}
