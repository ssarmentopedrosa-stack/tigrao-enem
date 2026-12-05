import { codigoCaca, type DesafioCaca, type GradeCaca } from "./caca-grade";

type Caso = readonly [enunciado: string, certa: string, distrator1: string, distrator2: string, explicacao: string];

const CASOS: Record<string, Caso> = {
  Inércia: [
    "Um ônibus freia subitamente. Por que um passageiro em pé tende a se inclinar para a frente?",
    "Seu corpo tende a manter a velocidade que tinha antes da freada.", "O ônibus transmite uma força para a frente ao corpo.", "A gravidade aumenta enquanto o ônibus freia.",
    "Pela inércia, o corpo tende a conservar seu movimento. O chão desacelera os pés primeiro, enquanto a parte superior do corpo tende a continuar avançando.",
  ],
  Refração: [
    "Uma aluna olha para uma moeda no fundo de uma piscina cheia. Por que a moeda parece estar mais perto da superfície?",
    "A luz sofre um desvio ao passar da água para o ar.", "A profundidade real da piscina diminui onde há luz.", "A luz fica parada na superfície da água.",
    "A luz passa da água para o ar e muda de direção. O olho interpreta os raios como se viessem em linha reta de uma posição mais próxima da superfície.",
  ],
  Entropia: [
    "Um cubo de gelo é colocado em água mais quente, num recipiente termicamente isolado. O que acontece com a entropia total enquanto o sistema vai ao equilíbrio?",
    "Ela aumenta durante a transferência espontânea de calor.", "Ela diminui porque o gelo fica mais frio.", "Ela fica constante porque a energia total se conserva.",
    "A energia total se conserva, mas a transferência espontânea de calor entre corpos a temperaturas diferentes aumenta a entropia total.",
  ],
  Frequência: [
    "Dois instrumentos emitem sons. Um produz 220 oscilações por segundo e o outro, 440. Qual som é mais agudo?",
    "O de 440 oscilações por segundo.", "O de 220 oscilações por segundo.", "Os dois têm a mesma altura musical.",
    "A altura musical depende da frequência. O som de 440 Hz tem frequência maior e é mais agudo.",
  ],
  Potência: [
    "Uma lâmpada usa 120 joules em 4 segundos. Qual foi a potência média nesse intervalo?",
    "30 W", "480 W", "124 W",
    "Potência é energia por unidade de tempo. Divida 120 J por 4 s para obter 30 W.",
  ],
  Impulso: [
    "Dois tênis fazem o pé perder a mesma quantidade de movimento ao tocar o chão. Um solado aumenta o tempo da frenagem. O que acontece com a força média de frenagem?",
    "Ela diminui no solado que prolonga a frenagem.", "Ela aumenta porque o pé fica mais tempo em contato.", "Ela fica igual porque o impulso é igual.",
    "O impulso é a mudança da quantidade de movimento. Para o mesmo impulso, aumentar o tempo reduz o módulo da força média.",
  ],
  Condução: [
    "Uma colher de metal e uma de madeira ficam na mesma panela quente. Qual cabo tende a esquentar mais rápido?",
    "O de metal, que conduz calor mais depressa.", "O de madeira, porque é melhor condutor.", "Ambos esquentam no mesmo ritmo por estarem na mesma panela.",
    "Em geral, o metal tem maior condutividade térmica que a madeira e transfere calor mais rapidamente até o cabo.",
  ],
  Empuxo: [
    "Em água parada, o que ocorre quando o empuxo sobre um corpo totalmente submerso é maior que seu peso?",
    "O corpo começa a acelerar para cima.", "O corpo permanece parado por estar submerso.", "O corpo acelera para baixo porque tem massa.",
    "O empuxo aponta para cima e o peso, para baixo. Nessas condições, a resultante inicial é para cima.",
  ],
  Osmose: [
    "Depois de colocar sal numa salada de pepino, aparece líquido no fundo do prato. De onde veio boa parte dessa água?",
    "Das células do pepino, para o meio externo mais concentrado.", "Do sal, que se transformou em água.", "Do meio externo, que perdeu água para as células.",
    "O sal aumenta a concentração de solutos fora das células. Por osmose, parte da água sai das células para esse meio.",
  ],
  Clorofila: [
    "Um grupo cultiva duas plantas idênticas com a mesma água e a mesma intensidade luminosa. Qual iluminação tende a ser mais aproveitada pela clorofila?",
    "Luz vermelha e azul.", "Luz predominantemente verde.", "Radiação infravermelha sem luz visível.",
    "A clorofila absorve bem luz nas faixas azul e vermelha e reflete boa parte da luz verde.",
  ],
  Vacina: [
    "Duas pessoas entram em contato com um vírus pela primeira vez. Uma foi vacinada contra ele. O que a vacinação pode proporcionar?",
    "Uma resposta imunológica mais rápida graças à memória imunológica.", "A impossibilidade de o vírus entrar no corpo.", "A substituição dos glóbulos brancos por anticorpos.",
    "A vacinação prepara o sistema imune para reconhecer componentes do agente. A proteção pode reduzir o risco de doença grave.",
  ],
  Eletrólise: [
    "Na missão em Marte, o gerador precisa transformar água em hidrogênio e oxigênio. O que deve ser fornecido para provocar essa transformação?",
    "Energia elétrica, aplicada por eletrodos.", "Apenas um filtro de papel.", "Somente a luz que ilumina a bancada.",
    "Na eletrólise, a energia elétrica provoca a reação química. Filtrar ou iluminar a água dessa maneira não a decompõe.",
  ],
  Destilação: [
    "Tigrão tem água com sal dissolvido. Qual ação permite recolher a água em outro recipiente e deixar o sal para trás?",
    "Aquecer a mistura e recolher o vapor depois de condensado.", "Passar a mistura por um filtro de papel.", "Mexer a água até o sal evaporar primeiro.",
    "Na destilação simples, a água evapora e pode ser recolhida por condensação. O sal dissolvido fica no recipiente inicial.",
  ],
  Catalisador: [
    "Dois frascos com a mesma quantidade de reagentes chegam ao equilíbrio em tempos diferentes. O mais rápido tinha um catalisador. Por que ele acelerou a reação?",
    "Ofereceu um caminho com menor energia de ativação.", "Aumentou a massa total do sistema.", "Transformou todas as partículas do catalisador em produto.",
    "O catalisador oferece um caminho que exige menos energia de ativação e acelera a aproximação ao equilíbrio.",
  ],
  Mediana: [
    "Cinco alunos estudaram 10, 15, 20, 30 e 100 minutos. Qual é a mediana dos tempos?",
    "20 minutos", "30 minutos", "35 minutos",
    "Os cinco valores já estão ordenados. A mediana é o terceiro valor, que deixa dois tempos de cada lado.",
  ],
  Probabilidade: [
    "Há 3 fichas verdes e 2 azuis, todas igualmente prováveis, em um envelope. Qual é a chance de sortear uma ficha azul?",
    "2/5", "3/5", "2/3",
    "São dois resultados favoráveis entre cinco fichas possíveis. A probabilidade é 2/5, ou 40%.",
  ],
  Porcentagem: [
    "Um simulado tem 40 questões. Se uma aluna acerta 75% delas, quantas ela acertou?",
    "30 questões", "25 questões", "32 questões",
    "Setenta e cinco por cento corresponde a três quartos. Três quartos de 40 são 30.",
  ],
  Urbanização: [
    "Uma região passou de 40% para 65% da população vivendo em cidades. Que processo o dado indica?",
    "Urbanização.", "Aumento da latitude.", "Intensificação da erosão.",
    "A proporção da população urbana aumentou. Esse é o critério indicado pelo conceito de urbanização.",
  ],
  Aquífero: [
    "Uma cidade quer proteger a água que abastece seus poços. Qual ação favorece a recarga do aquífero?",
    "Preservar solo permeável nas áreas por onde a chuva infiltra.", "Asfaltar as áreas de infiltração.", "Canalizar a chuva para que ela saia o mais rápido possível.",
    "A água da chuva precisa infiltrar para recarregar o aquífero. O solo permeável facilita esse processo.",
  ],
  Erosão: [
    "Depois de retirar a cobertura vegetal de uma encosta, a chuva passou a arrastar mais terra. Que ação ajuda a reduzir esse problema?",
    "Restabelecer a cobertura do solo.", "Manter todo o solo descoberto.", "Concentrar a água da chuva em uma trilha descendo a encosta.",
    "A cobertura vegetal reduz o impacto direto da chuva e pode conter o escoamento que carrega partículas do solo.",
  ],
  Abolição: [
    "Um texto afirma que a Lei Áurea, sozinha, garantiu terra, renda e direitos políticos aos libertos. Qual é a melhor correção?",
    "A lei extinguiu a escravidão, enquanto a inclusão social exigia outras medidas.", "A lei proibiu o acesso de libertos ao trabalho remunerado.", "A lei distribuiu terras a todos os libertos.",
    "A Lei Áurea extinguiu juridicamente a escravidão. Seu texto não criou políticas de terra, renda ou inclusão política.",
  ],
  Quilombo: [
    "Uma exposição apresenta Palmares como organização coletiva que resistiu à escravidão. Que aspecto ela destaca?",
    "A ação de pessoas negras na construção de territórios de resistência.", "A imposição da escravidão por comunidades autônomas.", "O fim imediato da escravidão em todo o Brasil colonial.",
    "O exemplo destaca a agência das pessoas escravizadas e de seus descendentes na organização de comunidades de resistência.",
  ],
  Censura: [
    "Um decreto de governo impede a circulação de um jornal por criticar autoridades. Que prática o exemplo caracteriza?",
    "Censura à imprensa.", "Ampliação do sufrágio.", "Descentralização administrativa.",
    "A medida controla o conteúdo que pode ser publicado e restringe a circulação de críticas ao poder.",
  ],
  Ética: [
    "Uma escola debate divulgar as notas dos alunos no mural. Qual pergunta é propriamente ética?",
    "Que responsabilidades a escola tem com a privacidade e a dignidade dos estudantes?", "Quantas folhas são necessárias para imprimir a lista?", "Em qual corredor há espaço para o mural?",
    "A pergunta ética examina valores, direitos e responsabilidades envolvidos na decisão.",
  ],
  Empirismo: [
    "Uma turma quer descobrir se uma lâmpada aquece mais a bancada que outra. Qual proposta se aproxima de uma atitude empirista?",
    "Comparar temperaturas em condições equivalentes e confrontar a hipótese com as medidas.", "Decidir por dedução sem observar as lâmpadas.", "Aceitar a resposta mais repetida, sem verificar.",
    "A atitude empirista dá peso à observação e à experiência para sustentar ou corrigir uma afirmação.",
  ],
  Maiêutica: [
    "Um professor responde a uma afirmação fazendo perguntas para o aluno perceber uma contradição. Com que método essa abordagem se parece?",
    "Maiêutica socrática.", "Cópia de um gabarito.", "Memorização por repetição literal.",
    "A maiêutica usa perguntas para investigar ideias e ajudar o interlocutor a examinar suas próprias respostas.",
  ],
  Socialização: [
    "Num time novo, uma jogadora aprende a respeitar turnos, códigos de convivência e sinais dos colegas. Que processo isso exemplifica?",
    "Socialização.", "Estratificação por renda.", "Redução da diversidade cultural.",
    "A convivência no time transmite normas, práticas e valores de um grupo.",
  ],
  Estigma: [
    "Um estudante passa a ser tratado como incapaz somente por vir de um bairro com má reputação. Qual ideia explica melhor essa situação?",
    "Estigma social.", "Aumento da mobilidade social.", "Reconhecimento de mérito acadêmico.",
    "O julgamento transfere ao indivíduo uma marca social desvalorizada e pode gerar discriminação.",
  ],
  Desigualdade: [
    "Duas escolas cobram a mesma pesquisa online, mas só uma oferece equipamentos e internet aos estudantes. Qual aspecto importa para comparar as condições?",
    "O acesso desigual aos recursos necessários à atividade.", "O tamanho dos arquivos como única causa.", "A existência do mesmo enunciado como garantia de igualdade.",
    "Ter a mesma tarefa não garante condições equivalentes. Equipamentos e conexão influenciam as oportunidades disponíveis.",
  ],
  Metáfora: [
    "Em uma campanha de leitura, o cartaz diz que a biblioteca é uma ponte para o futuro. O que a palavra ponte sugere?",
    "A leitura pode abrir caminhos e oportunidades.", "A biblioteca fica sobre um rio.", "O futuro é uma construção de concreto.",
    "A frase usa uma imagem de ligação e travessia para comunicar o papel formativo da biblioteca.",
  ],
  Ironia: [
    "Ao ver o ônibus chegar quarenta minutos atrasado, uma pessoa diz ‘Que pontualidade!’. Qual efeito o contexto produz?",
    "A fala critica o atraso usando um elogio aparente.", "A fala informa que o ônibus chegou cedo.", "A fala elogia literalmente o horário do ônibus.",
    "O elogio contradiz o que aconteceu. Essa oposição entre fala e contexto produz a ironia.",
  ],
  Coesão: [
    "Num texto, duas ideias precisam indicar contraste: ‘A biblioteca tem bons livros. Poucos alunos conseguem frequentá-la.’ Qual conector funciona melhor entre elas?",
    "No entanto.", "Por isso.", "Além disso.",
    "‘No entanto’ marca oposição entre a qualidade do acervo e a dificuldade de acesso.",
  ],
  Perspectiva: [
    "Ao desenhar uma linha de trem vista de frente, uma artista faz os trilhos se aproximarem no horizonte. O que ela quer representar?",
    "A sensação de profundidade na imagem plana.", "A mudança física de largura dos trilhos.", "A passagem de tempo entre dois quadros.",
    "Na perspectiva, linhas paralelas parecem convergir à distância. Isso cria a impressão de profundidade numa superfície plana.",
  ],
  Colagem: [
    "Para comentar a publicidade, um grupo recorta anúncios de revistas e reorganiza as peças em um painel. Que procedimento usa?",
    "Colagem.", "Gravura em matriz.", "Mosaico de pedras.",
    "A colagem cria uma nova composição com recortes e materiais já existentes.",
  ],
  Gravura: [
    "Uma turma quer produzir várias cópias de um desenho usando uma placa de madeira entalhada. Qual procedimento combina com esse objetivo?",
    "Entintar a matriz e imprimi-la sobre o papel.", "Pintar cada cópia à mão sem utilizar a placa.", "Fotografar a placa e deixá-la sem impressão.",
    "Na xilogravura, a madeira entalhada funciona como matriz. Sua impressão permite reproduzir a imagem.",
  ],
  Capoeira: [
    "Uma escola quer apresentar a capoeira em seu contexto cultural. Que atividade faz mais sentido?",
    "Organizar uma roda com jogo corporal, música e estudo de suas origens afro-brasileiras.", "Ensinar apenas golpes isolados com objetivo de nocaute.", "Apresentar os movimentos como um esporte de origem europeia.",
    "A capoeira reúne jogo, luta, musicalidade e expressão corporal ligados à história afro-brasileira.",
  ],
  Agilidade: [
    "Uma jogadora de futsal precisa mudar rapidamente de direção sem perder o controle do corpo. Qual exercício trabalha melhor essa capacidade?",
    "Percurso com mudanças de direção diante de sinais diferentes.", "Corrida contínua em linha reta e ritmo fixo.", "Alongamento parado durante todo o treino.",
    "O percurso exige reagir e redirecionar o corpo com velocidade e controle, componentes da agilidade.",
  ],
  Cooperação: [
    "Uma turma quer que mais estudantes participem do jogo. Qual regra incentiva a cooperação?",
    "O gol só conta depois que diferentes colegas participam da jogada.", "Cada aluno recebe pontos apenas por manter a bola consigo.", "Quem erra um passe fica de fora do restante da aula.",
    "Uma meta comum que depende da contribuição de vários colegas estimula participação e cooperação.",
  ],
  Although: [
    "Complete a frase em inglês. ‘___ the bus was late, Lina arrived before the exam began.’",
    "Although", "Because", "Therefore",
    "‘Although’ significa ‘embora’. O atraso poderia dificultar a chegada, mas Lina chegou a tempo.",
  ],
  However: [
    "Complete o contraste. ‘The website is popular. ___, some students cannot access it.’",
    "However", "Because", "Also",
    "‘However’ introduz uma ressalva: apesar da popularidade, nem todos conseguem acessar o site.",
  ],
  Actually: [
    "Uma estudante diz ‘I thought it was Wednesday. Actually, it is Thursday.’ Qual é a melhor leitura de *actually*?",
    "Ela corrige a ideia anterior com ‘na verdade’.", "Ela introduz um hábito recente com ‘atualmente’.", "Ela indica que o dia seguinte é quinta-feira.",
    "‘Actually’ é usado aqui para corrigir uma informação e significa ‘na verdade’.",
  ],
  Aunque: [
    "Complete a frase em espanhol. ‘___ hacía frío, salimos a caminar.’",
    "Aunque", "Entonces", "Mientras",
    "‘Aunque’ indica concessão: apesar do frio, as pessoas saíram para caminhar.",
  ],
  Todavía: [
    "Num aviso, lê-se ‘La biblioteca todavía está cerrada’. O que isso informa?",
    "A biblioteca ainda está fechada.", "A biblioteca fechou pela última vez.", "A biblioteca reabrirá hoje de manhã.",
    "Em espanhol, ‘todavía’ indica continuidade. Até o momento do aviso, a biblioteca permanece fechada.",
  ],
  Embarazada: [
    "Um cartaz de saúde diz ‘Consultas para mujeres embarazadas’. A quem ele se dirige?",
    "A mulheres grávidas.", "A mulheres tímidas.", "A mulheres que se sentem constrangidas.",
    "‘Embarazada’ é um falso cognato e significa ‘grávida’ em espanhol.",
  ],
  Constituição: [
    "Em uma redação sobre jovens que abandonam a escola por falta de transporte, como usar o artigo 205 da Constituição para sustentar o argumento?",
    "Relacionar o direito à educação à necessidade de condições concretas para chegar à escola.", "Concluir que a previsão de um direito elimina as barreiras de acesso.", "Citar a Constituição sem explicar como ela se relaciona com o abandono.",
    "O repertório funciona quando você mostra a distância entre a garantia do direito à educação e as condições reais para exercê-lo.",
  ],
  "Quarto de Despejo": [
    "Qual argumento o diário de Carolina Maria de Jesus ajuda a desenvolver numa redação sobre insegurança alimentar?",
    "A experiência da fome revela desigualdades que a cidade pode tornar invisíveis.", "Um relato individual prova que existe fome em todos os domicílios do país.", "Citar o título da obra basta para explicar as causas da fome.",
    "A obra dá visibilidade a experiências concretas de fome e exclusão. Ela pode dialogar com dados e políticas públicas sem fazer o papel de uma estatística.",
  ],
  "Paulo Freire": [
    "Numa redação sobre desinteresse escolar, qual proposta dialoga com a educação defendida por Paulo Freire?",
    "Partir das experiências dos estudantes e construir discussões em que eles façam perguntas.", "Trocar toda discussão por cópia silenciosa de respostas.", "Avaliar apenas a repetição literal do que o professor disse.",
    "A perspectiva dialógica valoriza o diálogo, a participação e a reflexão crítica sobre a realidade dos estudantes.",
  ],
  "Milton Santos": [
    "Num texto sobre desigualdade digital, qual argumento se conecta a Por uma Outra Globalização?",
    "As tecnologias podem integrar territórios enquanto seus benefícios continuam distribuídos de modo desigual.", "O aumento das conexões elimina automaticamente as desigualdades.", "Serviços digitais funcionam da mesma forma em todo lugar.",
    "A reflexão de Milton Santos ajuda a discutir como a integração global convive com acessos e benefícios desiguais.",
  ],
  Estatuto: [
    "Uma redação discute crianças afastadas da escola para trabalhar. Como usar o Estatuto da Criança e do Adolescente?",
    "Ligar a proteção integral a medidas que assegurem educação e enfrentem o trabalho infantil.", "Tratar a frequência à escola apenas como preferência da família.", "Citar o Estatuto como se ele dispensasse ações de fiscalização e apoio.",
    "O repertório fundamenta uma discussão de proteção integral e permite ligar a garantia de direitos a ações concretas.",
  ],
  "Ailton Krenak": [
    "Uma redação trata da deterioração de um rio do qual várias comunidades dependem. Qual argumento dialoga com Ailton Krenak?",
    "Tratar a saúde do rio e a vida das comunidades como questões ligadas.", "Avaliar o rio somente pelo preço da água que pode vender.", "Separar por completo as decisões ambientais das condições de vida da população.",
    "Krenak questiona a separação entre seres humanos e natureza. O vínculo com o rio dá substância ao argumento sobre a interdependência.",
  ],
  Desenvolvimento: [
    "Duas cidades têm a mesma renda média, mas uma oferece transporte acessível, escola e saúde com mais alcance. Como Amartya Sen ajuda a comparar as duas?",
    "Observe as liberdades e oportunidades reais que os moradores têm para viver como valorizam.", "Considere apenas a renda média e conclua que as condições são idênticas.", "Compare unicamente a quantidade de lojas em cada cidade.",
    "A abordagem de Sen avalia capacidades e liberdades efetivas. Rendas parecidas podem coexistir com oportunidades bastante diferentes.",
  ],
  Modernidade: [
    "Num texto sobre mudanças frequentes de emprego, qual uso da modernidade líquida de Bauman é mais consistente?",
    "Relacionar a ideia de instabilidade dos vínculos às condições concretas desse tipo de trabalho.", "Afirmar que toda mudança de emprego é causada diretamente pela internet.", "Usar o conceito para concluir que nenhum vínculo duradouro existe.",
    "A noção de fluidez pode iluminar a instabilidade dos vínculos quando é ligada a um contexto. Ela não substitui a análise das causas.",
  ],
};

const CASOS_ALTERNATIVOS: Record<string, Caso> = {
  Constituição: [
    "Uma redação discute a falta de material acessível para estudantes com deficiência. Como o direito à educação pode fortalecer o argumento?",
    "Relacionando o direito às adaptações que permitem estudar em condições de acesso.", "Concluindo que a matrícula, sozinha, garante a inclusão.", "Colocando o artigo no texto sem relacioná-lo às barreiras.",
    "Reconheça o direito e explique que adaptações e recursos tornam possível exercê-lo em situações concretas.",
  ],
  "Quarto de Despejo": [
    "O enunciado pede um argumento sobre moradia precária nas cidades. Como usar o diário de Carolina Maria de Jesus?",
    "Associando o relato da vida na favela à exclusão urbana e à falta de serviços básicos.", "Tratando o diário como um censo de todas as cidades brasileiras.", "Mencionando apenas que Carolina Maria de Jesus foi uma escritora famosa.",
    "A experiência narrada dá concretude ao problema social. A análise precisa mostrar sua ligação com a moradia e a estrutura da cidade.",
  ],
  "Paulo Freire": [
    "Um grêmio quer melhorar a participação dos alunos nas decisões da escola. Qual ação se aproxima da ideia de diálogo de Paulo Freire?",
    "Criar rodas de escuta e construir propostas a partir dos problemas relatados pelos estudantes.", "Deixar que somente a direção defina as propostas da turma.", "Pedir aos alunos que copiem regras de participação já prontas.",
    "O diálogo cria espaço para ouvir experiências, investigar problemas em conjunto e construir soluções.",
  ],
  "Milton Santos": [
    "Um município passou a vender pela internet, mas negócios sem conexão estável continuam excluídos. Qual leitura pode ser sustentada com Milton Santos?",
    "A integração ao mercado pode gerar oportunidades e aprofundar diferenças de acesso ao mesmo tempo.", "A venda online distribui oportunidades de modo idêntico em qualquer território.", "A conexão resolve todas as desigualdades sem outras ações.",
    "A globalização aproxima mercados, mas as oportunidades dependem da infraestrutura e da posição de cada grupo nesse processo.",
  ],
  Estatuto: [
    "Uma redação trata de adolescentes que não conseguem atendimento de saúde perto de casa. Como usar o Estatuto da Criança e do Adolescente?",
    "Ligar a proteção integral à necessidade de garantir acesso efetivo aos serviços de saúde.", "Concluir que citar a lei basta para demonstrar que o atendimento funciona.", "Tratar o acesso à saúde como uma questão apenas de preferência individual.",
    "O Estatuto ajuda a fundamentar a garantia de direitos. Para aplicar o repertório, ligue essa garantia ao obstáculo concreto discutido no texto.",
  ],
  "Ailton Krenak": [
    "Uma redação discute os efeitos de um garimpo sobre a água e a vida de comunidades. Qual argumento se aproxima de Ailton Krenak?",
    "Considerar a integridade do ambiente e o modo de vida das comunidades como questões interligadas.", "Reduzir a questão a quanto ouro pode ser extraído.", "Avaliar os efeitos sobre a água como irrelevantes para as pessoas.",
    "O pensamento de Krenak permite discutir a interdependência entre ambiente, cultura e vida coletiva.",
  ],
  Desenvolvimento: [
    "Um município gera empregos, mas o transporte caro dificulta o acesso a eles. Qual pergunta dialoga com Amartya Sen?",
    "Quem consegue transformar a existência de vagas em oportunidades reais de trabalho?", "Quantas vagas existem, independentemente de quem consegue chegar até elas?", "Qual empresa é a mais conhecida da cidade?",
    "A existência formal de vagas não garante a liberdade efetiva de ocupá-las. As condições de acesso fazem parte da análise.",
  ],
  Modernidade: [
    "Uma redação discute a instabilidade de vínculos nas redes sociais. Qual uso do conceito de Bauman é mais pertinente?",
    "Vincular a ideia de fluidez a exemplos de vínculos que se formam e se desfazem rapidamente.", "Afirmar que vínculos estáveis desapareceram de toda a sociedade.", "Trocar a explicação do problema pelo nome do autor.",
    "O repertório funciona ao iluminar o fenômeno discutido com exemplos concretos, sem transformar o conceito em uma explicação universal.",
  ],
};

function alternativasDoCaso(caso: Caso, variacao: string) {
  const [enunciado, certa, distrator1, distrator2, explicacao] = caso;
  const alternativas = [certa, distrator1, distrator2];
  const rotacao = [...variacao].reduce((n, c) => (31 * n + c.charCodeAt(0)) % 3, 0);
  return { enunciado, certa, explicacao, alternativas: [...alternativas.slice(rotacao), ...alternativas.slice(0, rotacao)] };
}

export function perguntaRevanche(termo: string, recuperado: boolean, dia: string) {
  if (!Object.hasOwn(CASOS, termo)) return null;
  const caso = !recuperado && Object.hasOwn(CASOS_ALTERNATIVOS, termo) ? CASOS_ALTERNATIVOS[termo] : CASOS[termo];
  return alternativasDoCaso(caso, termo + dia);
}

export function escolherAplicacao(desafio: DesafioCaca, grade: GradeCaca) {
  const disponiveis = grade.termos.filter((palavra) => Object.hasOwn(CASOS, palavra.termo));
  // O repertório aparece em todas as rodadas diárias. Os treinos usam a disciplina escolhida.
  const opcoes = desafio.formato === "diario" ? disponiveis.filter((p) => p.materia === "Repertório para redação") : disponiveis;
  const codigo = codigoCaca(desafio);
  const semente = [...codigo].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 0);
  const palavra = opcoes[semente % opcoes.length];
  if (!palavra) return null;
  const [enunciado, certa, distrator1, distrator2, explicacao] = CASOS[palavra.termo];
  const alternativas = [certa, distrator1, distrator2];
  const rotacao = Math.floor(semente / Math.max(1, opcoes.length)) % alternativas.length;
  return {
    termo: palavra.termo, materia: palavra.materia, enunciado, certa, explicacao,
    alternativas: [...alternativas.slice(rotacao), ...alternativas.slice(0, rotacao)],
  };
}
