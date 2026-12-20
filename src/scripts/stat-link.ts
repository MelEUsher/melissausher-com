/**
 * A stat that links to a project card on this page opens that card's diagram on
 * arrival, so the click lands on the thing the stat describes. Without this
 * script the link still scrolls to the card; the diagram stays one click away.
 */
export const initStatLinks = () => {
  document.addEventListener('click', (event) => {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('[data-stat-anchor]');
    if (!link || event.defaultPrevented) return;
    const id = link.hash.slice(1);
    const diagram = id ? document.getElementById(id)?.querySelector<HTMLDetailsElement>('details.diagram') : null;
    if (diagram) diagram.open = true;
  });
};
