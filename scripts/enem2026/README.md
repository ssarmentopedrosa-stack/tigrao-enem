# Tigrão ENEM · Demais disciplinas · ENEM 2026

Complemento do pacote de Física. São 168 itens, cada um com o gabarito oficial da aplicação regular no seu caderno. Com os 16 de Física, são 184 entradas novas: as duas línguas estrangeiras contam separadamente, e a Q159 de Matemática foi anulada e não entra no treino. A Redação não é questão objetiva.

Abra `Conferir_lote_2026.html` para conferir disciplina, assunto, página da prova e gabarito. A distribuição por disciplina é editorial: o Inep publica por área. Não há resoluções geradas automaticamente nestas 168 entradas.

## Aplicar só depois de aprovar

1. Em um checkout local do Tigrão, copie o conteúdo de `scripts/` deste pacote para o diretório `scripts/` existente, sem apagar o que já está ali. Use também o pacote de Física se ainda não o aplicou.
2. Salve os quatro PDFs dos links abaixo no computador. O script foi testado com as cópias vinculadas, que têm a diagramação esperada. Não use PDF escaneado, outro caderno ou reaplicação.
3. Instale as dependências Python e confira sem gravar:
   ```
   python -m pip install -r scripts/enem2026/requirements.txt
   python scripts/aplicar_demais_2026.py --pdfs prova1.pdf gabarito1.pdf prova2.pdf gabarito2.pdf --check
   ```
4. Retire `--check` para gerar localmente os recortes das questões e aplicá-los aos 12 bancos e ao contador da tela inicial. As 12 matérias já existiam no app. Ciências da Natureza usa os bancos de Física, Química e Biologia, então não precisa de uma cópia extra. Não rode o sincronizador de Física para aplicar este complemento.
5. Faça o build e teste no checkout completo antes de publicar: língua estrangeira, uma questão com texto-base em outra página, uma questão em duas colunas, uma com opções gráficas, e a retomada. Não foi executado o build completo do jogo nesta entrega.

A forma de exibir os itens novos usa o suporte existente a alternativas em imagem: o enunciado e as alternativas vêm de recortes do caderno. A ampliação do jogo pode ser usada. Leitores de tela não leem o conteúdo desses recortes; para uma versão textual acessível, use a edição para leitor de tela oferecida pelo Inep ou revise as transcrições separadamente. Os PDFs completos e as imagens dos cadernos não são redistribuídos no ZIP.

### Arquivos
- [Inep: provas e gabaritos 2026](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/2026)
- `prova1.pdf`: [cópia do caderno azul 1](https://guiadoestudante.abril.com.br/wp-content/uploads/sites/4/2026/11/enem-2026-dia-1-azul.pdf)
- `gabarito1.pdf`: [cópia do gabarito azul 1](https://s4.static.brasilescola.uol.com.br/enem/2026/11/enem-2026-gabarito-dia-1-azul.pdf)
- `prova2.pdf`: [cópia do caderno azul 7](https://guiadoestudante.abril.com.br/wp-content/uploads/sites/4/2026/11/enem-2026-dia-2-azul.pdf)
- `gabarito2.pdf`: [cópia do gabarito azul 7](https://static.mundoeducacao.uol.com.br/vestibular/2026/11/enem-2026-gabarito-dia-2-azul.pdf)
