// Carte en étages : des cartes à icône reliées par des pointillés.
// Demande Cytoscape. Icônes Lucide (licence ISC, voir vendor/LICENSE-lucide.txt).
//   carto(boite, { nodes: [{ id, kind, label, detail, alert, x, y }], edges: [{ source, target, label }], root, onSelect, onMove })
(() => {
  const ICONS = {
    'globe': '<circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" />',
    'network': '<rect x="16" y="16" width="6" height="6" rx="1" /><rect x="2" y="16" width="6" height="6" rx="1" /><rect x="9" y="2" width="6" height="6" rx="1" /><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" /><path d="M12 12V8" />',
    'router': '<rect width="20" height="8" x="2" y="14" rx="2" /><path d="M6.01 18H6" /><path d="M10.01 18H10" /><path d="M15 10v4" /><path d="M17.84 7.17a4 4 0 0 0-5.66 0" /><path d="M20.66 4.34a8 8 0 0 0-11.31 0" />',
    'plug-zap': '<path d="M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z" /><path d="m2 22 3-3" /><path d="M7.5 13.5 10 11" /><path d="M10.5 16.5 13 14" /><path d="m18 3-4 4h6l-4 4" />',
    'cpu': '<rect width="16" height="16" x="4" y="4" rx="2" /><rect width="6" height="6" x="9" y="9" rx="1" /><path d="M15 2v2" /><path d="M15 20v2" /><path d="M2 15h2" /><path d="M2 9h2" /><path d="M20 15h2" /><path d="M20 9h2" /><path d="M9 2v2" /><path d="M9 20v2" />',
    'triangle-alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" />',
    'bug': '<path d="m8 2 1.88 1.88" /><path d="M14.12 3.88 16 2" /><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1" /><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6" /><path d="M12 20v-9" /><path d="M6.53 9C4.6 8.8 3 7.1 3 5" /><path d="M6 13H2" /><path d="M3 21c0-2.1 1.7-3.9 3.8-4" /><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4" /><path d="M22 13h-4" /><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4" />',
    'server': '<rect width="20" height="8" x="2" y="2" rx="2" ry="2" /><rect width="20" height="8" x="2" y="14" rx="2" ry="2" /><line x1="6" x2="6.01" y1="6" y2="6" /><line x1="6" x2="6.01" y1="18" y2="18" />',
    'user': '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />',
    'mail': '<rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />',
    'link': '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />',
    'hash': '<line x1="4" x2="20" y1="9" y2="9" /><line x1="4" x2="20" y1="15" y2="15" /><line x1="10" x2="8" y1="3" y2="21" /><line x1="16" x2="14" y1="3" y2="21" />',
    'phone': '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />',
    'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />',
    'building-2': '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" /><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" /><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" /><path d="M10 6h4" /><path d="M10 10h4" /><path d="M10 14h4" /><path d="M10 18h4" />',
    'map-pin': '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" />',
    'key-round': '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" /><circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />',
    'crosshair': '<circle cx="12" cy="12" r="10" /><line x1="22" x2="18" y1="12" y2="12" /><line x1="6" x2="2" y1="12" y2="12" /><line x1="12" x2="12" y1="6" y2="2" /><line x1="12" x2="12" y1="22" y2="18" />',
    'flag': '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" x2="4" y1="22" y2="15" />',
    'bell': '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />',
    'newspaper': '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" /><path d="M18 14h-8" /><path d="M15 18h-5" /><path d="M10 6h8v4h-8V6Z" />',
    'rss': '<path d="M4 11a9 9 0 0 1 9 9" /><path d="M4 4a16 16 0 0 1 16 16" /><circle cx="5" cy="19" r="1" />',
    'workflow': '<rect width="8" height="8" x="3" y="3" rx="2" /><path d="M7 11v4a2 2 0 0 0 2 2h4" /><rect width="8" height="8" x="13" y="13" rx="2" />',
    'layers': '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" /><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" /><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />',
    'wallet': '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" /><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />',
    'plane': '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />',
    'fingerprint': '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" /><path d="M14 13.12c0 2.38 0 6.38-1 8.88" /><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" /><path d="M2 12a10 10 0 0 1 18-6" /><path d="M2 16h.01" /><path d="M21.8 16c.2-2 .131-5.354 0-6" /><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" /><path d="M8.65 22c.21-.66.45-1.32.57-2" /><path d="M9 6.8a6 6 0 0 1 9 5.2v2" />',
    'id-card': '<path d="M16 10h2" /><path d="M16 14h2" /><path d="M6.17 15a3 3 0 0 1 5.66 0" /><circle cx="9" cy="11" r="2" /><rect x="2" y="5" width="20" height="14" rx="2" />',
    'search': '<circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />',
    'circle-dot': '<circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="1" />',
    'shield-alert': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="M12 8v4" /><path d="M12 16h.01" />',
    'box': '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" />',
  };
  // kind : [icône, couleur, nom dans la légende]
  const KINDS = {
    host: ["globe", "accent", "Cible"], domain: ["globe", "accent", "Domaine"], subdomain: ["globe", "text", "Sous-domaine"],
    ip: ["router", "high", "Adresse IP"], port: ["plug-zap", "high", "Port"], service: ["server", "info", "Service"], tech: ["cpu", "info", "Technologie"],
    vuln: ["triangle-alert", "crit", "Vulnérabilité"], exploit: ["bug", "crit", "Exploit"], cve: ["shield-alert", "crit", "CVE"], cwe: ["layers", "med", "CWE"],
    ioc: ["fingerprint", "crit", "IOC"], alert: ["bell", "crit", "Alerte"], campaign: ["flag", "high", "Campagne"], actor: ["user", "high", "Acteur"],
    ttp: ["workflow", "med", "Technique"], hunt: ["crosshair", "ok", "Chasse"], feeditem: ["newspaper", "info", "Article"], source: ["rss", "info", "Source"],
    email: ["mail", "high", "E-mail"], username: ["id-card", "med", "Pseudo"], account: ["id-card", "med", "Compte"], person: ["user", "ok", "Personne"],
    url: ["link", "info", "URL"], hash: ["hash", "muted", "Empreinte"], breach: ["key-round", "crit", "Fuite"], sanction: ["triangle-alert", "crit", "Sanction"],
    asn: ["network", "info", "ASN"], netblock: ["network", "info", "Bloc réseau"], phone: ["phone", "high", "Téléphone"], image: ["image", "muted", "Image"],
    company: ["building-2", "ok", "Entreprise"], org: ["building-2", "ok", "Organisation"], vat: ["building-2", "ok", "N° TVA"], wallet: ["wallet", "med", "Portefeuille"],
    aircraft: ["plane", "info", "Avion"], geo: ["map-pin", "crit", "Position"], place: ["map-pin", "crit", "Lieu"], address: ["map-pin", "crit", "Adresse"],
    onion: ["layers", "muted", "Site .onion"], keyword: ["search", "muted", "Mot-clé"],
  };
  const OTHER = ["box", "muted", "Autre"];
  const COL = 132, ROW = 138, GROUP_OVER = 8;
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const kindOf = (kind) => KINDS[kind] || (kind ? [OTHER[0], OTHER[1], kind] : OTHER);
  const svg = (icon, color, size = 24) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[icon]}</svg>`;
  const dataUri = (s) => "data:image/svg+xml;utf8," + encodeURIComponent(s);

  const short = (label) => { const s = String(label).replace(/^https?:\/\/(www\.)?/, ""); return s.length > 15 ? s.slice(0, 14) + "…" : s; };

  // Au-delà de GROUP_OVER feuilles du même type sous un même parent, une seule carte avec le compte.
  function group(nodes, edges, open) {
    const degree = {}, parent = {};
    for (const e of edges) { degree[e.source] = (degree[e.source] || 0) + 1; degree[e.target] = (degree[e.target] || 0) + 1; parent[e.target] = e.source; }
    const groups = {};
    for (const n of nodes) if (degree[n.id] === 1 && parent[n.id] && n.x == null && !n.alert) (groups[parent[n.id] + "|" + n.kind] ||= []).push(n);
    const hidden = new Set(), addNodes = [], addEdges = [];
    for (const [key, list] of Object.entries(groups)) {
      if (list.length <= GROUP_OVER || open.has(key)) continue;
      list.forEach((n) => hidden.add(n.id));
      addNodes.push({ id: "group:" + key, kind: list[0].kind, label: `${list.length} éléments`, group: key });
      addEdges.push({ source: parent[list[0].id], target: "group:" + key });
    }
    return { nodes: nodes.filter((n) => !hidden.has(n.id)).concat(addNodes), edges: edges.filter((e) => !hidden.has(e.target)).concat(addEdges) };
  }

  // Arbre en étages. Avec une racine imposée, les liens se suivent dans les deux sens.
  function layout(nodes, edges, root) {
    const next = Object.fromEntries(nodes.map((n) => [n.id, []])), incoming = {};
    for (const e of edges) {
      if (!next[e.source] || !next[e.target]) continue;
      next[e.source].push(e.target); incoming[e.target] = true;
      if (root) next[e.target].push(e.source);
    }
    const alone = nodes.filter((n) => !next[n.id].length && !incoming[n.id]).map((n) => n.id);
    const seen = new Set(alone), children = {}, pos = {};
    const roots = [];
    const walk = (start) => {
      if (seen.has(start)) return;
      seen.add(start); roots.push(start);
      for (let queue = [start]; queue.length;) {
        const id = queue.shift();
        children[id] = next[id].filter((c) => !seen.has(c) && seen.add(c));
        queue.push(...children[id]);
      }
    };
    if (root) walk(root);
    nodes.filter((n) => !incoming[n.id]).forEach((n) => walk(n.id));
    nodes.forEach((n) => walk(n.id));
    let column = 0, depthMax = -1;
    const place = (id, depth) => {
      depthMax = Math.max(depthMax, depth);
      const xs = children[id].map((c) => place(c, depth + 1));
      const x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : COL * column++;
      pos[id] = { x, y: depth * ROW };
      return x;
    };
    roots.forEach((id) => place(id, 0));
    // Les éléments sans lien sont rangés dessous, en grille.
    const width = Math.max(column, Math.min(8, alone.length));
    alone.forEach((id, i) => { pos[id] = { x: (i % width) * COL, y: (depthMax + 1 + Math.floor(i / width)) * ROW }; });
    return pos;
  }

  // Courbe en S : départ et arrivée verticaux, points de contrôle à mi-hauteur.
  const sameRow = (e) => Math.abs(e.source().position("y") - e.target().position("y")) < 70;
  const down = (e) => e.target().position("y") > e.source().position("y");
  function control(e, i) {
    const s = e.source().position(), t = e.target().position(), h = down(e) ? 32 : -32;
    const y0 = s.y + h, y1 = t.y - h, dx = t.x - s.x, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
    const cx = i ? dx : 0, cy = dy / 2;
    return { weight: (cx * dx + cy * dy) / len2, distance: (cy * dx - cx * dy) / Math.sqrt(len2) };
  }
  function style() {
    const text = css("text"), surface = css("surface"), border = css("border"), crit = css("crit"), accent = css("accent"), muted = css("muted");
    const dot = dataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><circle cx="5" cy="5" r="5" fill="${crit}"/></svg>`);
    const icon = (n) => { const k = kindOf(n.data("kind")); return dataUri(svg(k[0], css(k[1]) || text)); };
    return [
      { selector: "node", style: {
        shape: "round-rectangle", width: 114, height: 64, "background-color": surface, "border-width": 1, "border-color": border,
        "background-image": icon, "background-width": "24px", "background-height": "24px", "background-position-x": "50%", "background-position-y": "11px",
        label: "data(short)", "font-family": "Atkinson Mono, monospace", "font-size": 11, color: text, "text-valign": "center", "text-margin-y": 19 } },
      { selector: "node[?alert]", style: { "border-color": crit, "background-image": (n) => [icon(n), dot], "background-width": ["24px", "10px"], "background-height": ["24px", "10px"],
        "background-position-x": ["50%", "109px"], "background-position-y": ["11px", "-5px"], "background-clip": ["none", "none"], "background-image-containment": ["over", "over"], "bounds-expansion": 8 } },
      { selector: "node[?group]", style: { "border-style": "dashed", "border-color": muted } },
      { selector: "node[?root], node:selected", style: { "border-width": 2, "border-color": accent } },
      { selector: "edge", style: { width: 1.3, "line-color": muted, "line-style": "dashed", "line-dash-pattern": [5, 5], opacity: 0.6,
        "curve-style": (e) => sameRow(e) ? "straight" : "unbundled-bezier", "edge-distances": "endpoints",
        "source-endpoint": (e) => sameRow(e) ? "outside-to-node" : down(e) ? "0% 50%" : "0% -50%", "target-endpoint": (e) => sameRow(e) ? "outside-to-node" : down(e) ? "0% -50%" : "0% 50%",
        "control-point-weights": (e) => [control(e, 0).weight, control(e, 1).weight], "control-point-distances": (e) => [control(e, 0).distance, control(e, 1).distance] } },
      { selector: "edge.near", style: { "line-color": accent, opacity: 1, label: "data(label)", "font-size": 10, color: text, "text-background-color": surface, "text-background-opacity": 1, "text-background-padding": 3 } },
    ];
  }

  window.carto = function carto(box, options) {
    const open = new Set();
    box.classList.add("carto");
    box.innerHTML = `<div class="carto-view" role="img" aria-label="Carte de ${options.nodes.length} éléments"></div>
      <div class="carto-tools"><button type="button" class="ghost" data-z="1.3" aria-label="Zoomer">+</button><button type="button" class="ghost" data-z="0.77" aria-label="Dézoomer">−</button><button type="button" class="ghost" data-fit>Tout voir</button></div>
      <div class="carto-detail" hidden aria-live="polite"></div>
      <div class="carto-legend"></div>`;
    const detail = box.querySelector(".carto-detail");
    const cy = cytoscape({ container: box.querySelector(".carto-view"), minZoom: 0.08, maxZoom: 2, boxSelectionEnabled: false });

    const fit = () => {
      cy.resize(); cy.fit(undefined, 36);
      if (cy.zoom() > 1.15) { cy.zoom(1.15); cy.center(); }
      // Trop large pour être lisible : on garde une taille lisible, centrée sur la racine.
      const first = cy.nodes("[?root]").nonempty() ? cy.nodes("[?root]") : cy.nodes().min((n) => n.position("y")).ele;
      if (cy.zoom() < 0.6 && first) { cy.zoom(0.6); cy.center(first); cy.panBy({ x: 0, y: 100 - cy.height() / 2 }); }
    };
    const draw = () => {
      const { nodes, edges } = group(options.nodes, options.edges, open);
      const ids = new Set(nodes.map((n) => n.id)), pos = layout(nodes, edges, options.root);
      cy.elements().remove();
      cy.add(nodes.map((n) => ({ data: { ...n, short: short(n.label), root: n.id === options.root },
        position: n.x != null && n.y != null ? { x: n.x, y: n.y } : pos[n.id] })));
      cy.add(edges.filter((e) => ids.has(e.source) && ids.has(e.target)).map((e) => ({ data: { source: e.source, target: e.target, label: e.label || "" } })));
      cy.style(style());
      fit();
    };
    draw();

    const kinds = [...new Set(options.nodes.map((n) => n.kind))];
    box.querySelector(".carto-legend").innerHTML = kinds.map((k) => { const [icon, color, name] = kindOf(k); return `<span>${svg(icon, `var(--${color})`, 15)}${esc(name)}</span>`; }).join("");
    box.querySelector(".carto-tools").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.z) cy.zoom({ level: cy.zoom() * b.dataset.z, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } }); else fit();
    });
    cy.on("position", "node", (e) => e.target.connectedEdges().updateStyle());
    cy.on("tap", "node", (e) => {
      const n = e.target.data();
      if (n.group) { open.add(n.group); draw(); return; }
      cy.edges().removeClass("near"); e.target.connectedEdges().addClass("near");
      if (options.onSelect) return options.onSelect(n);
      detail.hidden = false;
      detail.innerHTML = `<b>${esc(n.label)}</b><small>${esc(kindOf(n.kind)[2])}</small>${n.detail ? `<div>${esc(n.detail)}</div>` : ""}`;
    });
    cy.on("tap", (e) => { if (e.target === cy) { detail.hidden = true; cy.edges().removeClass("near"); } });
    if (options.onMove) cy.on("dragfree", "node", (e) => { if (!e.target.data("group")) options.onMove(e.target.id(), e.target.position()); });

    // Les couleurs sont dessinées dans un canvas : il faut les relire quand le thème change.
    const theme = new MutationObserver(() => { if (box.isConnected && !cy.destroyed()) cy.style(style()); else theme.disconnect(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.fonts?.ready.then(() => { if (!cy.destroyed()) cy.style(style()); });
    return cy;
  };
})();
