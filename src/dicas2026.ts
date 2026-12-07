const guia: Record<number, string> = {
  95: "Siga os fios a partir de cada amperímetro. Qual mede a corrente de um ramo e qual mede a soma das correntes dos ramos?",
  97: "No modelo clássico do enunciado, acompanhe a distância entre elétron e núcleo. Como a lei de Coulomb liga essa distância à intensidade da força?",
  98: "Multiplique a quantidade de cada fonte de calor pela potência individual. Só depois de somar tudo converta de watts para Btu/h.",
  99: "Use a massa de resíduos coletados e separe a fração orgânica. Converta toneladas em quilogramas antes de passar de massa para volume de biogás.",
  104: "Se o trecho que vibra ficou menor, a frequência sobe ou desce? Compare os comprimentos pela razão inversa e procure a frequência na tabela.",
  106: "Aplique os critérios separadamente: a fonte se renova em escala humana? O recurso de que ela depende varia com o clima?",
  108: "Pressão constante é um caminho horizontal no gráfico. Siga de A até B e identifique as fases antes e depois da fronteira.",
  111: "Se o momento total é zero, como se comparam os módulos dos momentos dos produtos? Escreva a energia cinética em função do momento e da massa.",
  112: "Substitua a temperatura na fórmula da resistência do sensor. Depois calcule os potenciais de A e B usando o mesmo ponto de referência.",
  113: "O cronômetro começa na emissão e para no retorno do eco. Que distância total o sinal percorre nesse intervalo?",
  116: "O volume do líquido B mudou? Use a interface como referência e compare as pressões na mesma altura, em vez de medir a partir do fundo.",
  119: "Calcule a energia no modo ligado e no modo de espera separadamente. Para a porcentagem, qual é o consumo total que vai no denominador?",
  122: "Divida o gasto pelos quatro ocupantes e converta para a unidade do eixo do gráfico antes de comparar os transportes.",
  125: "Imagine a potência da lâmpada espalhada por uma esfera. Que parte chega à folha? Use a curva para separar luz incidente de luz absorvida.",
  132: "O feixe encontra gotículas suspensas no ar. O que acontece com as direções da luz depois desse encontro?",
  134: "Compare a velocidade da água ao sair da abertura com a quantidade que passa por segundo. Qual delas afeta o alcance do jato?",
};

export function dicaFisica2026(id: string): string | undefined {
  const m = /^ENEM-CN-2026-REG-D2-C7-Q(\d+)$/.exec(id);
  return m ? guia[Number(m[1])] : undefined;
}
