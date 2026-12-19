# Como manter o portfólio da Jack Designer

Use Node.js 24, versão usada nos testes locais. Rode `npm ci` em um clone novo e `npm run dev` para visualizar o site.

## Novo projeto com página própria

1. Guarde a foto original autorizada fora da pasta pública. Exporte uma cópia WebP sem metadados de localização, com até 2.000 px de largura. Confira a imagem quanto a dados pessoais, reflexos e referências de endereço. Salve em `public/projetos/` com nome curto, sem espaços ou acentos.
2. Abra `data/catalogo.ts`. Na lista `projetos`, duplique uma linha completa antes do fechamento da lista, mantendo a vírgula. Preencha os seis campos na ordem abaixo.

| Campo | O que colocar |
| --- | --- |
| slug | Identificador único da URL, em minúsculas com hífen. Evite mudar depois. |
| nome | Nome autorizado ou descrição genérica |
| arquivo | Nome do WebP sem extensão nem pasta |
| alt | Descrição objetiva da foto para quem usa leitor de tela |
| texto | Características visíveis, sem deduzir cidade, materiais ou resultados |
| servico | Identificador de uma das entradas da lista servicos |

3. A ordem define os três destaques do topo. Os demais aparecem em “Ver mais projetos”. O site gera a página, os metadados, a referência no formulário e as entradas nos sitemaps. Para trocar a foto de um serviço, ajuste o último campo desse serviço para o slug de um projeto do mesmo grupo.
4. Verifique `/projetos/seu-slug` e o botão de orçamento. Confira a referência no formulário sem enviar uma mensagem.

## Acervo com filtros

A galeria por cliente e categoria usa `data/portfolio.json` de forma independente. Para incluir a mesma foto também nos filtros, copie uma entrada, use o nome do cliente e uma categoria existente (`acm`, `letra_caixa`, `luminoso` ou `painel_impresso`). Use em `file_name` o nome completo de um arquivo em `public/portfolio/`. Use `ordem` numérica para priorizar ou `null` para manter a ordem normal.

Para novos vídeos, adicione as versões MP4 e WebM com o mesmo nome em `public/portfolio/`. Acrescente o identificador sem extensão em `DEFAULT_IDS` de `components/Videos.tsx` e atualize a quantidade no teste.

## Antes de publicar

Rode `npm test`, `npm run lint`, `npm run build`, `npm run test:seo` e `npx tsc --noEmit`. Revise as fotos, os links internos, o telefone e a mensagem em telas pequenas e grandes. O formulário prepara o texto no WhatsApp. O envio depende da confirmação da pessoa no aplicativo.

## Domínios e indexação

A origem canônica é `https://www.jackdesigner.com.br`, definida em `data/catalogo.ts`. O domínio antigo `jackdesign.com.br` com e sem www e o domínio novo sem www usam redirecionamento permanente na hospedagem. Não duplique o redirecionamento no Next.js. Ao migrar a hospedagem, confira HTTPS e o destino de cada variante com caminho e parâmetros de campanha.

Após o build, `npm run test:seo` verifica o HTML estático, os dois sitemaps e as diretivas do robots.txt. Os links de orçamento com parâmetros apontam para o mesmo canônico `/orcamento`.
