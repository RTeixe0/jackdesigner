# Painel da Jack Designer

## Prévia privada no computador

Na pasta do projeto, com Node 24, instale as dependências com `npm ci` se necessário. Rode `npm run build` e `npm run painel:local`. Abra http://127.0.0.1:3158/painel neste computador. O servidor só aceita a interface local. Em outro terminal privado na mesma pasta, use `npm run painel:acesso` para consultar a senha da prévia. Não cole a saída em chats ou capturas de tela.

A pasta ignorada `.painel-local/` conserva a senha aleatória e o banco do computador. Proteja essa pasta. Ela não é sincronizada com o site. O comando normal `npm start` não ativa o modo local.

Para executar os testes de integração, pare a prévia antes de usar a porta 3158. Execute `npm test`, `npm run lint`, `npm run build`, `npx tsc --noEmit`, `npm run test:seo` e `npm run test:painel`. O último inicia servidores temporários, verifica o bloqueio sem configuração e reinicia com SQLite isolado. Não utiliza a base da empresa.

## Ativação no domínio público com Supabase Free

1. Confirme que está no projeto novo dedicado à Jack Designer, com Storage e Data API habilitados. Confira a tabela de migrações antes de aplicar. Caso ainda não tenha sido aplicada, execute uma única vez a migração [20261219220841_jack_painel.sql](supabase/migrations/20261219220841_jack_painel.sql) no SQL Editor desse projeto. No repositório ela fica em `supabase/migrations/`. O script pressupõe tabelas e bucket novos. Não use o projeto inativo.
2. Confirme as quatro tabelas `jd_session`, `jd_daily`, `jd_limits` e `jd_photo` com RLS ativo. Os papéis anon e authenticated não recebem acesso às tabelas nem às funções `jd_count` e `jd_hit`. O bucket `jd-webp` deve permanecer privado, aceitando apenas image/webp de até 750.000 bytes. Não adicione políticas públicas. O login do dono é próprio do site e dispensa Supabase Auth. Mantenha o cadastro de usuários do Supabase fechado se não houver outro uso.
3. Na Vercel, configure **somente no ambiente Production**, no servidor, as três variáveis abaixo. Não use o prefixo NEXT_PUBLIC. Não grave valores no Git nem compartilhe capturas de credenciais. O modo local não usa o Supabase e a URL de prévia da Vercel não libera o painel.

| Variável | Origem |
| --- | --- |
| `SUPABASE_URL` | URL do projeto no formato https://identificador.supabase.co |
| `SUPABASE_SECRET_KEY` | Chave secreta do servidor do projeto dedicado, com prefixo sb_secret_. Ela tem privilégios elevados e ignora RLS. |
| `JACK_OWNER_HASH` | Conteúdo exato do arquivo privado `~/.local/state/jackdesigner-producao/JACK_OWNER_HASH` |

4. O acesso de produção já foi gerado neste computador. Para consultar somente a senha, abra um terminal privado na pasta do projeto e rode `npm --silent run painel:senha`. Guarde a senha no gerenciador do iPhone. Não compartilhe a tela, os valores ou os arquivos. A senha da prévia é diferente. Na primeira configuração de uma instalação nova, `npm run painel:gerar` cria uma pasta privada em `~/.local/state/jackdesigner-producao/` sem mostrar nenhum valor. O comando não sobrescreve acessos existentes. Somente o conteúdo de JACK_OWNER_HASH vai para a Vercel. Para uma rotação planejada, preserve a pasta antiga em local protegido até validar a nova credencial e atualizar o hash em produção. A mudança de hash invalida as sessões anteriores.
5. Quando autorizado, publique a versão com essas variáveis. Abra https://www.jackdesigner.com.br/painel no Safari e valide a entrada, o compartilhamento e a publicação de uma foto autorizada. Em outra aba privada, confira o portfólio, uma visita e os cliques. Retire a foto de teste e verifique se desapareceu. O servidor precisa receber VERCEL_ENV=production e o host www.jackdesigner.com.br.

## O que fica guardado

O PostgreSQL armazena títulos, serviços, sessões, limites e totais diários. Os incrementos são atômicos. A foto original fica no aparelho. O navegador reduz a imagem e o servidor converte para WebP sem metadados. O servidor consulta o registro de publicação antes de buscar o WebP privado. Somente fotos confirmadas ficam disponíveis pelo site. A retirada oculta o registro antes de excluir o objeto. Não permite recuperar downloads anteriores. Em caso de falha entre as duas operações, confira registros com published=false e objetos privados correspondentes antes de uma limpeza manual. Use a interface Storage para remover arquivos, nunca DELETE em storage.objects.

Se faltar configuração ou ocorrer indisponibilidade, o painel não libera operações privadas. O acervo original do Git e o orçamento continuam disponíveis. Fotos novas, métricas e login dependem do Supabase. Não há sincronização automática com a prévia. Mantenha cópias separadas do banco e dos arquivos.

## Limites do plano gratuito

O [plano Free](https://supabase.com/pricing) inclui 500 MB de banco por projeto, 1 GB de arquivos, 5 GB de tráfego de saída e mais 5 GB de saída em cache. As franquias de tráfego são distintas. Não conte com a cota de cache para imagens privadas. Uma foto de 750 kB baixada mil vezes representa cerca de 750 MB de transferência, além de outros dados. Confira Usage no Supabase e o consumo de funções e tráfego na Vercel. Projetos gratuitos podem pausar após uma semana de inatividade. Há limite de dois projetos gratuitos ativos. Confirme as condições antes de ativar serviços adicionais.

## Testes sem credenciais

Use Node 24. O comando `npm run test:supabase` roda PostgreSQL embarcado com papéis de teste e uma tabela simulando o catálogo do Storage. Também executa o SDK oficial com respostas HTTP simuladas. Esses testes verificam permissões, incrementos, publicação e retirada. Não validam a configuração real do projeto, a rede ou as permissões efetivas da chave. Verifique esses itens somente após autorização.

Referências oficiais de [chaves](https://supabase.com/docs/guides/api/api-keys), [controle de acesso](https://supabase.com/docs/guides/database/postgres/row-level-security) e [armazenamento privado](https://supabase.com/docs/guides/storage/buckets/fundamentals).

## Interpretação dos resultados

As métricas próprias começam com a ativação. Não recuperam histórico do Analytics, do Perfil da Empresa ou do Search Console. A contagem usa dias corridos em São Paulo incluindo hoje. Uma visita começa em uma aba nova ou após 30 minutos sem navegação ou cliques em links. Um clique em orçamento abre o formulário. WhatsApp inclui os links diretos e o botão de abertura no formulário. Nenhum deles confirma mensagem enviada, contrato ou venda. O botão de orçamento que leva diretamente ao WhatsApp conta só como WhatsApp.

Os totais diários não incluem nome, telefone, conteúdo do orçamento nem endereço IP. O controle de volume usa identificadores derivados do IP com validade curta. A contagem pode variar por bloqueio de scripts, automação ou falha de rede. Não há rastreamento de pessoas únicas. As ações com a sessão ativa do dono são desconsideradas. A sessão dura até sete dias e pode ser encerrada em Sair. Não há cadastro aberto.
