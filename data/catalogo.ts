export const site = "https://www.jackdesigner.com.br";
export const areas = ["Mogi Guaçu", "Mogi Mirim"];
export const servicos = [
  [
    "fachadas-em-acm",
    "Fachadas em ACM",
    "Uma nova frente para a loja, com recortes para portas, vitrines e letreiros.",
    "O ACM é um painel de alumínio composto. Antes de escolher a cor, observe onde terminam a marquise e a vitrine. Dividir os painéis de acordo com esses limites ajuda a alinhar as juntas e a destacar o nome da loja.",
    "A área de revestimento, as dobras, a estrutura de apoio e a retirada da fachada antiga influenciam o valor. Envie uma foto de frente e outra de lado para mostrar a profundidade da marquise.",
    "lorien",
  ],
  [
    "letras-caixa",
    "Letras caixa",
    "Letras em relevo para destacar a marca na fachada ou na recepção.",
    "Para quem passa de carro, o tamanho e o espaçamento das letras precisam funcionar a distância. Na recepção, é possível valorizar detalhes menores do logotipo e o efeito das sombras na parede.",
    "O número de letras, a profundidade das peças, o acabamento e o tipo de fixação alteram o custo. Envie o logotipo e informe se a aplicação será interna ou externa.",
    "entre-nos",
  ],
  [
    "letreiros-luminosos",
    "Letreiros luminosos",
    "Nomes e símbolos iluminados para identificar a entrada à noite.",
    "A luz pode aparecer na face das letras ou formar um contorno na parede. Uma foto do ponto ao anoitecer ajuda a avaliar o contraste com vitrines, postes e outros letreiros.",
    "O tamanho, a distribuição dos pontos de luz, a passagem dos cabos e o acesso para manutenção entram no orçamento. Informe onde há energia próxima à instalação.",
    "tijuca-boteco",
  ],
  [
    "comunicacao-visual",
    "Comunicação visual",
    "Da entrada ao balcão, uma identidade que orienta quem chega.",
    "Comece pelo percurso do cliente. A fachada identifica o negócio, a placa ajuda a localizar a porta e a sinalização interna indica o destino. Cores, letras e símbolos devem funcionar em cada distância de leitura.",
    "O valor varia com o número de ambientes, formatos e materiais. Liste as peças necessárias e envie fotos do caminho da rua até o atendimento.",
    "escritorio",
  ],
  [
    "placas-comerciais",
    "Placas comerciais",
    "Identificação frontal e lateral para lojas e pontos de atendimento.",
    "Uma placa perpendicular à fachada ajuda quem caminha pela calçada a ver o estabelecimento antes de chegar à porta. Uma placa frontal atende melhor quem olha do outro lado da rua.",
    "Uma ou duas faces, dimensões, suporte e altura de instalação fazem diferença. Mostre em uma foto a circulação de pedestres e os obstáculos próximos.",
    "placa-lateral",
  ],
  [
    "sinalizacao-interna",
    "Sinalização interna",
    "Identificação de salas, recepções e acessos dentro do estabelecimento.",
    "Marque os pontos onde o visitante precisa decidir para onde seguir. Reserve as setas para esses locais e use nomes curtos e legíveis nas portas. Na recepção, separe a marca das orientações de circulação.",
    "Quantidade de placas, textos diferentes, superfície de aplicação e necessidade de trocar informações afetam o custo. Envie uma lista de ambientes e fotos das paredes e portas.",
    "iluminacao-interna",
  ],
].map(([slug, nome, resumo, texto, custo, exemplo]) => ({
  slug,
  nome,
  resumo,
  texto,
  custo,
  exemplo,
}));
export const projetos = [
  [
    "lorien",
    "Lórien",
    "01-fachada-lorien",
    "Fachada cinza com letras douradas e marquise sobre a entrada",
    "O dourado do nome se repete sob a marquise. A faixa de cor acompanha a entrada e separa a área da Lórien da fachada vizinha.",
    "fachadas-em-acm",
  ],
  [
    "tijuca-boteco",
    "Tijuca Boteco",
    "05-luminoso-tijuca-boteco",
    "Letreiro iluminado em amarelo sobre faixa escura na parede de pedra",
    "O nome em letras altas domina a faixa. A palavra Boteco, menor e entre duas linhas, completa a leitura sem disputar espaço com o nome principal.",
    "letreiros-luminosos",
  ],
  [
    "recanto-dos-anjos",
    "Recanto dos Anjos",
    "06-fachada-recanto-dos-anjos",
    "Fachada lilás com nome iluminado acima da vitrine ao entardecer",
    "O letreiro acompanha a largura da entrada. O brilho quente das letras contrasta com o lilás da fachada e mantém a identificação acima da vitrine.",
    "letreiros-luminosos",
  ],
  [
    "entre-nos",
    "Entre Nós",
    "04-letras-entre-nos",
    "Letras douradas em relevo sobre fundo verde-escuro",
    "O nome da clínica ocupa a linha principal. A descrição em letras menores segue o mesmo acabamento, com traços laterais que organizam a composição.",
    "letras-caixa",
  ],
  [
    "escritorio",
    "Escritório de contabilidade",
    "02-fachada-escritorio",
    "Faixa azul que acompanha a curva da fachada de esquina",
    "A curva cria mais de um ponto de leitura. O símbolo central fica acima da porta e as informações complementares se distribuem pelas laterais.",
    "comunicacao-visual",
  ],
  [
    "clinica",
    "Spasso Santa Clara",
    "03-fachada-clinica",
    "Fachada clara com painéis em tons neutros e identificação escura",
    "As formas diagonais dividem as áreas claras e escuras da frente. A identificação fica concentrada na parte superior, ao lado do acesso.",
    "fachadas-em-acm",
  ],
  [
    "monte-libano",
    "Espaço Monte Líbano",
    "07-letras-monte-libano",
    "Letras pretas em relevo sobre parede clara",
    "A luz lateral projeta a sombra das letras na parede. O contraste do preto sobre o fundo claro reforça a leitura das duas linhas.",
    "letras-caixa",
  ],
  [
    "placa-lateral",
    "Placa lateral",
    "08-placa-lateral",
    "Placa escura projetada para fora da fachada sobre a vitrine",
    "A placa apresenta a marca em outro ângulo. Quem se aproxima pela lateral pode ver o nome antes de ficar de frente para a vitrine.",
    "placas-comerciais",
  ],
  [
    "boteco-tijuca",
    "Boteco Tijuca",
    "09-placa-boteco-tijuca",
    "Placa suspensa de contorno irregular com lettering branco",
    "As letras brancas se destacam no fundo amadeirado. A peça suspensa fica abaixo da cobertura, emoldurada pela vegetação.",
    "placas-comerciais",
  ],
  [
    "iluminacao-interna",
    "Símbolo iluminado",
    "10-iluminacao-interna",
    "Contorno dourado iluminado sobre uma parede verde",
    "O desenho é formado por linhas curvas e luz ao redor do contorno. A parede verde funciona como fundo para o símbolo, sem texto adicional.",
    "sinalizacao-interna",
  ],
].map(([slug, nome, arquivo, alt, texto, servico]) => ({
  slug,
  nome,
  foto: "/projetos/" + arquivo + ".webp",
  alt,
  texto,
  servico,
}));
export function fotoDe(slug: string) {
  return projetos.find((p) => p.slug === slug)!;
}
export function meta(
  path: string,
  title: string,
  description: string,
  projeto = projetos[0],
) {
  const url = site + path;
  const image = { url: site + projeto.foto, alt: projeto.alt };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      locale: "pt_BR",
      siteName: "Jack Designer",
      type: "website",
      images: [image],
    },
    twitter: {
      card: "summary_large_image" as const,
      title,
      description,
      images: [image],
    },
  };
}
export const opcoes: Record<string, string> = {
  "fachadas-em-acm":
    "Na reforma de uma fachada comercial, avaliamos o que pode ser reaproveitado da estrutura. O projeto define a divisão dos painéis em ACM e os pontos de fixação antes da fabricação e da instalação.",
  "letras-caixa":
    "Na fachada para lojas, compare a letra caixa iluminada com a versão sem luz. Se o ponto já recebe iluminação externa, o relevo pode ser suficiente para dar destaque ao nome.",
  "letreiros-luminosos":
    "Em letreiros luminosos em LED, a cor da luz muda a aparência da marca à noite. Vale comparar a iluminação frontal com a luz indireta sobre o fundo.",
  "comunicacao-visual":
    "A comunicação visual para empresas também inclui adesivos e adesivação de vitrines. Para envelopamento ou plotagem de veículos, informe o modelo, o ano e quais partes da carroceria receberão a arte.",
  "placas-comerciais":
    "Para uma imagem grande ou uma campanha, considere um painel impresso. Para informações permanentes, leve em conta a exposição à chuva e ao sol ao escolher a base da placa.",
  "sinalizacao-interna":
    "Para portas de vidro, avalie a aplicação de adesivos com contraste suficiente nos dois sentidos. Em paredes, considere placas que possam ser substituídas quando a sala mudar de função.",
};
