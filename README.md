# Ponto de Luz Semijoias

Site da loja: catálogo por categoria, página de cada peça, sacola, cupons e pedido pelo WhatsApp.

## Dia a dia (sem programar)

1. No rodapé, toque em **Área da loja** (ou coloque `#admin` no fim do endereço). Na primeira vez em cada aparelho, crie uma senha.
2. O painel tem cinco partes: **Peças**, **Nova peça**, **Promoções**, **Loja e cupons** e **Ajustes**.
3. Cada mudança entra numa lista. Em **Salvar e atualizar a loja**, tudo vai para o site de uma vez.

Banho, pedra, tamanho e garantia vazios não aparecem no site, e categoria sem peças também não. Em **Peças**, o filtro **Falta informação** mostra o que completar.
O banho é um texto só, em **Loja e cupons**, e aparece em todas as peças. Preencha o banho na peça só se ela for diferente.
Toda peça aparece como **Por encomenda**. Para mudar, edite a peça e marque **Pronta entrega**. O aviso da página inicial fica em **Loja e cupons**.
Vários tamanhos: escreva `14, 16, 18` e a cliente escolhe antes de comprar.

## No ar

Endereço: https://pontodeluzjoias.github.io (GitHub Pages, branch `main`).

- Pagamento, garantia e trocas e endereço de retirada ficam em **Loja e cupons**. Vazio não aparece no site.
- Com domínio próprio, preencher `REPO_FIXO` no começo de `js/loja.js`.

## Arquivos

| Arquivo | O que é |
|---|---|
| `catalogo.json` | Peças, preços, cupons e dados da loja (o painel gera) |
| `index.html` | Estrutura da página |
| `css/loja.css`, `css/vitrine.css`, `css/produto.css` | Visual. Cores no topo de `loja.css` |
| `js/loja.js` | Loja, sacola e painel. Cores das categorias em `TEMAS` |
| `js/efeitos.js` | Animações |
| `imagens/clima/` | Fotos decorativas de banco gratuito (autores e licença em `CREDITOS.md`). Não são peças à venda |
| `imagens/fotos/` | Fotos reais das peças |
| `imagens/logo-oficial.jpg` | Logo oficial, arquivo original da loja |
| `imagens/logo-*.webp` | Logo oficial recortado, sem fundo |
