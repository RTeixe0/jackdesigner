# Google no painel da Jack Designer

Abra [o painel](https://www.jackdesigner.com.br/painel) com o acesso habitual. **Resultados** mostra as visitas, os cliques do site e uma sugestão para o período escolhido. Em **Google**, veja quais buscas trazem visitas e quais páginas recebem atenção. Toque em uma lista para abrir os detalhes. Compare com os pedidos e as vendas que você anotou. Uma visita, um clique ou um evento principal não confirma uma venda.

O painel compara dois períodos seguidos de 28 dias. Confira as datas em cada fonte. O Search Console usa dias no horário do Pacífico e exclui datas que o Google indica como incompletas. O GA4 consulta até ontem pelo horário de Brasília. Confira se a propriedade está configurada nesse fuso. Os dados recentes podem mudar. Um traço indica um valor indisponível. As listas mostram até 25 itens. As buscas omitidas pelo Google podem fazer a soma das linhas diferir do total.

## Ativação automática pelo responsável técnico

1. Confira se a propriedade de URL https://www.jackdesigner.com.br/ já tem dados no Search Console. No Analytics, confirme que o site envia dados para a propriedade correta. Anote o ID numérico da propriedade GA4, diferente do identificador de medição iniciado por G-.
2. No projeto da empresa no Google Cloud, habilite Search Console API e Google Analytics Data API. Use uma conta de serviço dedicada, sem papel administrativo no projeto. Conceda ao e-mail dessa conta acesso restrito à propriedade do Search Console e acesso de leitor à propriedade do Analytics. O servidor usa somente os escopos de leitura.
3. Na Vercel, em Production, configure como sensíveis `JACK_GOOGLE_SERVICE_ACCOUNT` com o JSON da conta de serviço em uma linha, incluindo client_email e private_key, e `JACK_GA4_PROPERTY_ID` com o ID numérico. Mantenha chaves em local seguro. Nunca as envie por mensagem nem use NEXT_PUBLIC. Preserve o acesso atual e as demais variáveis do painel. Publique a configuração autorizada.
4. Entre no painel e confira a identificação **API**, as datas e os totais com o Google. Os relatórios são reutilizados por até 15 minutos no servidor. Só uma sessão autorizada os recebe. O login, as fotos e as métricas do site são independentes dessas APIs. O painel não instala tags de rastreamento nem configura eventos no Google.

## Enquanto faltar acesso

**Arquivo local.** Exporte CSV em português ou inglês para cada período. No Search Console use o gráfico diário com 28 datas no formato AAAA-MM-DD, consultas e páginas. No GA4 use canais, cidades ou dispositivos com sessões, páginas com visualizações e eventos com a coluna de eventos principais. Em Google → Abrir relatórios em CSV selecione a data final do período recente e abra os arquivos correspondentes. Depois selecione o período anterior. Confira as datas manualmente quando o arquivo não as trouxer. Os arquivos ficam no navegador apenas enquanto a aba Google do painel estiver aberta.

**Histórico privado.** Para dispensar a importação no celular, o responsável pode configurar `JACK_GOOGLE_SNAPSHOT` como variável sensível de produção com um JSON compacto. Use apenas dados agregados oficiais, sem pessoas, contatos, códigos ou parâmetros de URL. A raiz contém `periods`, uma lista de um ou dois objetos, do mais recente para o mais antigo. Cada objeto tem `start` e `end` inclusivos em AAAA-MM-DD, 28 dias completos consecutivos, e pelo menos um dos grupos a seguir.

- `gsc` admite clicks, impressions, ctr em percentual de 0 a 100, position e listas queries e pages. Cada linha é uma lista com nome, cliques, impressões, CTR em percentual e posição média, nessa ordem.
- `ga4` admite sessions e listas channels, pages, devices, cities e events. Cada linha contém nome e valor numérico. Use sessões para canais, dispositivos e cidades, visualizações para páginas e contagem de eventos principais para eventos.

Omita campos indisponíveis. Use zero apenas se a fonte registrar zero. Cada fonte prioriza a API e usa o histórico privado quando a consulta não retornar dados utilizáveis. Substitua o histórico ao atualizar os períodos. Sem dados o painel informa a indisponibilidade.

Referências do Google para [Search Console](https://developers.google.com/webmaster-tools/v1/searchanalytics/query), [relatórios do GA4](https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/properties/batchRunReports) e [contas de serviço](https://developers.google.com/identity/protocols/oauth2/service-account).
