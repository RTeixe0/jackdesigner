# Painel da Jack Designer

## Prévia privada no computador

Na pasta do projeto, com Node 24, instale as dependências com `npm ci` se necessário. Rode `npm run build` e `npm run painel:local`. Abra http://127.0.0.1:3158/painel neste computador. O servidor só aceita a interface local. Em outro terminal privado na mesma pasta, use `npm run painel:acesso` para consultar a senha da prévia. Não cole a saída em chats ou capturas de tela.

A pasta ignorada `.painel-local/` conserva a senha aleatória e o banco do computador. Proteja essa pasta. Ela não é sincronizada com o site. O comando normal `npm start` não ativa o modo local.

Para executar os testes de integração, pare a prévia antes de usar a porta 3158. Execute `npm test`, `npm run lint`, `npm run build`, `npx tsc --noEmit`, `npm run test:seo` e `npm run test:painel`. O último inicia servidores temporários, verifica o bloqueio sem configuração e reinicia com SQLite isolado. Não utiliza a base da empresa.

## Ativação das contas individuais

Esta mudança não exige SQL novo. Preserve as tabelas com RLS e o bucket privado já configurados pela [migração inicial](supabase/migrations/20261219220841_jack_painel.sql). Não a reaplique. O painel mantém as permissões de banco restritas ao servidor.

### Antes da transição

1. No projeto dedicado da empresa, mantenha o provedor de e-mail habilitado, a confirmação de e-mail obrigatória e desative cadastro público e login anônimo. Confirme por canal independente quem controla cada uma das duas caixas. Não autorize uma conta apenas porque o endereço coincide. Confira também o UUID e a procedência da conta no Supabase Auth. Não use papéis fornecidos pelo cliente.
2. Para contas novas, um operador autorizado pode executar em ambiente privado de servidor `node scripts/provisionar.mjs owner` e, separadamente, `node scripts/provisionar.mjs admin`. Injete a URL e a chave secreta do projeto correto, os dois e-mails e a confirmação temporária `JACK_IDENTITY_CONFIRMED` igual ao papel da execução. O ID correspondente deve estar ausente. **Só use após comprovar a titularidade**. O script marca o endereço como confirmado, cria uma senha aleatória descartada, não envia mensagem e não adota contas existentes. Remova a confirmação temporária. Confira cada UUID em Authentication → Users. Nunca execute esse script no build ou exponha uma rota de provisionamento.
3. Em Authentication → Email Templates → Reset Password, use o código `{{ .Token }}` no corpo, sem link ou redirecionamento. Exemplo de mensagem — “Digite o código {{ .Token }} no painel Jack Designer para definir sua senha. Se não pediu a alteração, ignore a mensagem. Não compartilhe o código.” Configure código de 6 a 10 dígitos e validade curta, por exemplo 10 minutos. Use senha de pelo menos 12 caracteres. Confira os [modelos oficiais](https://supabase.com/docs/guides/auth/auth-email-templates).
4. O [envio padrão](https://supabase.com/docs/guides/auth/auth-smtp) é restrito aos membros da equipe do projeto e tem limite baixo. Para destinatários externos, configure SMTP próprio autorizado e verifique o remetente antes de ativar. Não dê acesso administrativo ao Supabase para contornar o limite. O painel responde igualmente para contas desconhecidas e falhas de entrega. A confirmação deve vir do recebimento efetivo por cada titular.

### Configuração privada na Vercel

Somente em Production e sem prefixo NEXT_PUBLIC. Não coloque valores em arquivos versionados, logs ou capturas.

| Variáveis do servidor | Uso |
| --- | --- |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Manter os valores existentes do projeto dedicado. |
| `SUPABASE_PUBLISHABLE_KEY` | Chave do mesmo projeto com prefixo sb_publishable_ para o cliente de autenticação no servidor. |
| `JACK_OWNER_ID`, `JACK_OWNER_EMAIL` | UUID e endereço confirmado do proprietário. |
| `JACK_ADMIN_ID`, `JACK_ADMIN_EMAIL` | UUID e endereço confirmado do administrador. Os dois IDs e os dois endereços precisam ser distintos. |
| `JACK_OWNER_HASH` | Manter até concluir os testes da transição. Remover ao ativar o modo final. |
| `JACK_AUTH_MODE` | Escolher a etapa abaixo. Publicar a configuração de cada etapa apenas após autorização. |

1. **Atual** — sem a variável ou com `atual`, a senha existente continua funcionando.
2. **Transição** — com `transicao`, mantenha o hash atual. Cada titular abre https://www.jackdesigner.com.br/painel no Safari, toca em **Esqueci minha senha**, recebe o código por e-mail, digita o código no painel, cria a senha e entra novamente. Teste Resultados, Fotos, Sair e novo acesso de cada perfil. Se a entrega falhar, mantenha o acesso anterior até corrigir. Se faltar a configuração das contas, a tela continua com o acesso anterior.
3. **Final** — só depois das duas confirmações use `supabase` e retire `JACK_OWNER_HASH`. Verifique que a senha anterior e as sessões antigas são negadas. O modo final permanece fechado se faltarem dados das contas. Em caso de falha, corrija a configuração das contas sem reativar a senha anterior.

Os dois papéis veem os resultados e podem publicar ou retirar fotos do painel. O servidor confere a identidade e o e-mail confirmado em cada acesso privado. A sessão local do painel dura até sete dias. **Sair** encerra a sessão atual. Uma troca de senha pelo código do painel invalida as sessões desse perfil. Em caso de perda de acesso, bloqueie a conta no Supabase e revogue as sessões no servidor antes de reabilitá-la.

### Validação isolada

Após o build e com a porta 3158 livre, execute `npm run test:auth`. O teste usa o SDK real com um servidor local simulado e banco temporário. Não envia mensagens. Ainda é necessário validar a identidade das contas, a entrega real dos códigos, o login no iPhone e as variáveis no ambiente autorizado.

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

Os totais diários não incluem nome, telefone, conteúdo do orçamento nem endereço IP. O controle de volume usa identificadores derivados do IP com validade curta. A contagem pode variar por bloqueio de scripts, automação ou falha de rede. Não há rastreamento de pessoas únicas. As ações com a sessão ativa do painel são desconsideradas. A sessão dura até sete dias e pode ser encerrada em Sair. Não há cadastro aberto.
