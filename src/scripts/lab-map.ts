/** Interactive lab plan: choosing a node shows its panel and highlights the links that touch it. */
const map = document.querySelector<HTMLElement>(".lab-map");

if (map) {
  // Independent of the animation switch (`js` class, off under reduced motion): the diagram is for everyone with scripts.
  document.documentElement.classList.add("lab-ready");
  const plan = map.closest<HTMLElement>(".lab-plan");
  const nodes = [...map.querySelectorAll<HTMLButtonElement>(".lab-node")];
  const links = [...map.querySelectorAll<SVGLineElement>(".link")];
  const panels = [...(plan?.querySelectorAll<HTMLElement>(".lab-panel") ?? [])];

  const select = (id: string) => {
    for (const node of nodes) node.setAttribute("aria-pressed", String(node.dataset.node === id));
    for (const panel of panels) panel.hidden = panel.id !== `lab-panel-${id}`;
    for (const link of links) link.classList.toggle("is-linked", link.dataset.from === id || link.dataset.to === id);
  };

  for (const node of nodes) {
    const id = node.dataset.node ?? "";
    node.addEventListener("click", () => select(id));
    node.addEventListener("focus", () => select(id));
    node.addEventListener("mouseenter", () => select(id));
  }

  const first = nodes[0]?.dataset.node;
  if (first) select(first);
}
