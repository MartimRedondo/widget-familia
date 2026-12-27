// Exemplo inventado, usado só na demonstração.
window.TROFEUS_CONFIG = {};
window.DEMO_SEED = () => {
  const food = a => Object.fromEntries(a.map(([name, by], i) => ["o" + i, { name, by, order: i + 1 }]));
  const ppl = food([["Martim", ""], ["Ana", ""], ["Rui", ""], ["Inês", ""]]);
  const P = [
    ["Melhor Doce", "cake", food([["Rabanadas", "Ana"], ["Aletria", "Rui"], ["Bolo-rei", "Inês"]]), 0],
    ["Melhor Salgado", "cloche", food([["Empadão", "Rui"], ["Bacalhau", "Ana"], ["Rissóis", "Martim"]]), 1],
    ["Receita Revelação", "star", food([["Mousse de castanha", "Martim"], ["Folhado de queijo", "Inês"]]), 0],
    ["Chef do Ano", "chef", ppl, 1], ["Pessoa Comédia", "mask", ppl, 2], ["Melhor Prenda", "gift", ppl, 3],
    ["DJ da Consoada", "note", ppl, 0], ["Coração de Ouro", "heart", ppl], ["Rei do Sofá", "crown", ppl], ["Personalidade do Ano", "tree", ppl],
  ];
  const cats = Object.fromEntries(P.map(([name, shape, opts, w], i) => ["c" + i, { name, shape, opts, order: i + 1, status: w === undefined ? "draft" : "revealed", ...(w === undefined ? {} : { winners: { ["o" + w]: { name: opts["o" + w].name, by: opts["o" + w].by } } }) }]));
  return { admin: "p1", events: { e26: { name: "Natal 2026", state: "live", order: 1, cats }, e27: { name: "Natal 2027", state: "future", order: 2, cats: Object.fromEntries(P.map(([name, shape], i) => ["c" + i, { name, shape, status: "draft", order: i + 1 }])) } } };
};
