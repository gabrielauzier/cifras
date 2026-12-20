---
title: An Ergonomic Model of Keyboard Fingering for Melodic Fragments
link: https://static.uni-graz.at/fileadmin/_Persoenliche_Webseite/parncutt_richard/Pdfs/PaSlClRaDe97_FingeringModel.pdf
---

# Dedilhado de teclado: regras, convenções e algoritmos

Pesquisa feita em 2026-12-19 para servir de base à função do site que vai sugerir o dedo de cada nota na tela de teclado.

A fonte principal é o artigo de Parncutt, Sloboda, Clarke, Raekallio e Desain (1997), que li no original. As outras fontes estão no fim da nota.

## Resposta curta

Existe convenção, mas não existe uma regra única.

- **Há convenções fortes** para a numeração dos dedos, para escalas e para evitar o polegar em tecla preta.
- **Não há um dedilhado correto por nota.** Pianistas experientes concordam entre si em cerca de 60% a 80% das notas de uma mesma peça.
- **Dá para calcular um bom dedilhado por regras.** O modelo de Parncutt atribui pontos de dificuldade a cada escolha de dedos, e o melhor dedilhado é o de menor soma.

Por isso, o site deve tratar o resultado como sugestão, e não como resposta certa.

## Convenções do ensino de piano

- **Numeração:** polegar é 1, indicador é 2, médio é 3, anelar é 4 e mínimo é 5, nas duas mãos.
- **Uma nota vizinha, um dedo vizinho:** notas seguidas da escala vão para dedos seguidos. É o princípio mais antigo, anterior ao piano.
- **Passagem do polegar:** para continuar subindo com a mão direita, o polegar passa por baixo do dedo 3 ou do 4. Descendo, o dedo 3 ou o 4 passa por cima do polegar. A mão esquerda faz o espelho.
- **Escala de Dó maior, mão direita:** 1 2 3 1 2 3 4 5. A mão esquerda, subindo: 5 4 3 2 1 3 2 1. Sol, Ré, Lá e Mi maior usam o mesmo desenho.
- **Polegar e mínimo fora das teclas pretas:** são os dedos mais curtos, e as teclas pretas ficam mais ao fundo. Há exceções aceitas, como em escalas de blues.
- **Acordes:** não há regra fixa. Usa-se a combinação que deixa a mão confortável.
- **Constância:** repetir o mesmo dedilhado em trechos iguais ajuda a memória.

## O modelo ergonômico de Parncutt (1997)

O modelo funciona em duas etapas:

1. Lista todos os dedilhados fisicamente possíveis para um trecho.
2. Dá pontos de dificuldade a cada um, somando 12 regras. O de menor soma é o previsto.

### Aberturas entre os dedos

A tabela diz quantos semitons cabem entre dois dedos da mão direita. Valores negativos são passagens: o polegar por baixo de um dedo, ou um dedo por cima do polegar.

| Dedos | Mínimo praticável | Mínimo confortável | Mínimo relaxado | Máximo relaxado | Máximo confortável | Máximo praticável |
| --- | --- | --- | --- | --- | --- | --- |
| 1-2 | -5 | -3 | 1 | 5 | 8 | 10 |
| 1-3 | -4 | -2 | 3 | 7 | 10 | 12 |
| 1-4 | -3 | -1 | 5 | 9 | 12 | 14 |
| 1-5 | -1 | 1 | 7 | 10 | 13 | 15 |
| 2-3 | 1 | 1 | 1 | 2 | 3 | 5 |
| 2-4 | 1 | 1 | 3 | 4 | 5 | 7 |
| 2-5 | 2 | 2 | 5 | 6 | 8 | 10 |
| 3-4 | 1 | 1 | 1 | 2 | 2 | 4 |
| 3-5 | 1 | 1 | 3 | 4 | 5 | 7 |
| 4-5 | 1 | 1 | 1 | 2 | 3 | 5 |

**[?]** Na extração do texto do PDF, os números das seis últimas linhas vieram colados (por exemplo, `1 112 35`). A separação acima é a única que mantém os valores em ordem crescente, mas vale conferir no PDF.

Para a mão esquerda, o artigo diz que a tabela vale espelhada. Para o par invertido (por exemplo, 2-1 em vez de 1-2), troca-se o sinal e a ordem dos limites.

Só entram na lista os dedilhados em que cada par de notas seguidas fica entre o mínimo e o máximo praticável. O modelo não permite tocar duas notas seguidas diferentes com o mesmo dedo.

### As 12 regras

| Nº | Regra | Pontos |
| --- | --- | --- |
| 1 | Estiramento | 2 por semitom acima do máximo confortável ou abaixo do mínimo confortável |
| 2 | Abertura pequena | Por semitom abaixo do mínimo relaxado: 1 se o par inclui o polegar, 2 se não inclui |
| 3 | Abertura grande | Por semitom acima do máximo relaxado: 1 se o par inclui o polegar, 2 se não inclui |
| 4 | Contagem de mudanças de posição | 2 por mudança completa da mão, 1 por meia mudança |
| 5 | Tamanho da mudança de posição | A diferença, em semitons, entre o intervalo da 1ª à 3ª nota e o limite confortável dos dedos usados |
| 6 | Dedo fraco | 1 a cada uso do dedo 4 ou do 5 |
| 7 | Três-quatro-cinco | 1 sempre que os dedos 3, 4 e 5 aparecem em sequência, em qualquer ordem |
| 8 | Três para quatro | 1 sempre que o dedo 3 é seguido pelo 4 |
| 9 | Quatro na preta | 1 quando os dedos 3 e 4 se seguem, em qualquer ordem, com o 3 na branca e o 4 na preta |
| 10 | Polegar na preta | 1 se o polegar toca tecla preta; mais 2 se a nota anterior é branca; mais 2 se a seguinte é branca |
| 11 | Mínimo na preta | Com o dedo 5 na preta: 2 se a nota anterior é branca; mais 2 se a seguinte é branca |
| 12 | Passagem do polegar | 1 por passagem no mesmo nível (branca para branca ou preta para preta); 3 se a nota de baixo é branca, tocada por outro dedo, e a de cima é preta, tocada pelo polegar |

Na regra 4, a mudança de posição é medida em grupos de três notas: acontece quando o intervalo entre a 1ª e a 3ª nota passa dos limites confortáveis dos dedos usados nelas. É uma mudança completa quando a nota do meio é tocada pelo polegar, fica entre as outras duas em altura, e o intervalo passa dos limites praticáveis.

### Limites do modelo, segundo os autores

- Vale só para a **mão direita** e para **melodias de uma nota por vez**, em trechos curtos.
- Os pesos foram escolhidos de forma intuitiva, pela experiência dos autores.
- Só considera a ergonomia. Não considera fraseado, articulação nem interpretação.
- No teste com estudos de Czerny, a maioria dos dedilhados dos pianistas estava entre os menos difíceis do modelo, mas o modelo também previu vários dedilhados que nenhum pianista recomendou.

## Como os programas calculam o dedilhado

- **Custo mais busca do menor caminho:** em vez de listar todos os dedilhados (são 5 × 4^(n−1) para n notas), usa-se programação dinâmica, que encontra o de menor custo percorrendo a música nota a nota. É o método de Nichols e Raphael (2007), com função de custo ajustável ao tamanho da mão.
- **Modelos estatísticos:** Nakamura, Saito e Yoshii (2019) treinaram modelos de Markov ocultos e redes neurais com dedilhados reais de pianistas. Os autores dizem que os modelos de Markov são o estado da arte.
- **Conjunto de dados PIG:** 150 peças com dedilhados usados em performances reais, anotados por pianistas experientes. Parte das peças tem pelo menos quatro pianistas cada.
- **PianoPlayer:** programa em Python que gera dedilhado para partituras MusicXML e MIDI, para uma ou duas mãos, minimizando o esforço. Tem opção de tamanho de mão, de XXS a XXL.

### Quanto os pianistas concordam entre si

Do artigo de Nakamura e colegas:

- Comparando dois pianistas, em média **60% a 80% das notas** são tocadas com o mesmo dedo.
- Nas peças de Bach, quatro pianistas usaram um único dedo em 39,3% das notas e dois dedos diferentes em 49,4%.
- Os autores concluem que pode haver vários dedilhados adequados para a mesma passagem.

**[?]** Os números de acerto de cada método (cerca de 62% a 65% para os modelos de Markov, contra cerca de 71% entre humanos, na medida geral) vieram de um resumo automático da segunda metade do artigo, e não do texto original. Confira no artigo antes de citar.

## O que isso significa para o site

- **Método recomendado:** as 12 regras de Parncutt como função de custo, com programação dinâmica para achar o menor custo. Cabe em JavaScript puro, sem dependências e sem dados de treino.
- **All of Me é um caso fácil para o modelo:** a mão esquerda toca uma nota por vez, e a direita no máximo duas juntas. A única tecla preta é o Fá sustenido.
- **O que o modelo não cobre e o site precisa resolver:**
  - **Mão esquerda:** espelhar a tabela de aberturas.
  - **Duas notas juntas na mão direita:** escolher um par de dedos cuja abertura caiba no intervalo, sem cruzar os dedos.
  - **Notas repetidas na mesma tecla:** o modelo não trata; a convenção mais simples é repetir o dedo.
  - **Pausas longas:** depois de uma pausa a mão pode se reposicionar, então o custo de mudança de posição deve ser zerado.
- **Tamanho da mão:** a tabela de aberturas assume uma mão adulta média. Um ajuste de tamanho de mão, como no PianoPlayer, é uma extensão natural.
- **Apresentação:** mostrar o dedilhado como sugestão e permitir corrigir à mão, já que pianistas divergem em uma a cada três ou quatro notas.

## Pontos de dúvida

**[?] Tabela de aberturas**: os valores das seis últimas linhas foram separados por mim a partir de números colados na extração do PDF.

- Na fonte: a tabela 1 do artigo, com seis colunas por par de dedos.
- Leitura provável: a separação mostrada acima, a única com valores em ordem crescente.

**[?] Taxas de acerto dos métodos estatísticos**: vieram de um resumo automático, não do texto do artigo.

- Na fonte, lido diretamente: a concordância de 60% a 80% entre dois pianistas e os números de Bach.
- Não conferido: os percentuais de cada método.

**Licenças**: não confirmei a licença do conjunto PIG nem a do PianoPlayer. Confira antes de usar dados ou código deles.

## Fontes

- [An Ergonomic Model of Keyboard Fingering for Melodic Fragments](https://static.uni-graz.at/fileadmin/_Persoenliche_Webseite/parncutt_richard/Pdfs/PaSlClRaDe97_FingeringModel.pdf), Parncutt e colegas, 1997
- [Statistical Learning and Estimation of Piano Fingering](https://ar5iv.labs.arxiv.org/html/1904.10237), Nakamura, Saito e Yoshii, 2019
- [Automatic piano fingering com programação dinâmica](https://archives.ismir.net/ismir2007/paper/000355.pdf), Nichols e Raphael, ISMIR 2007
- [PianoPlayer no PyPI](https://pypi.org/project/pianoplayer/3.0.1/)
- [The basics of piano keyboard fingering](https://hub.yamaha.com/keyboards/k-how-to/the-basics-of-piano-keyboard-fingering/), Yamaha
- [Fingering, em Fundamentals of Piano Practice](https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.18.html)
- [Are There Rules About Piano Fingering?](https://playpiano.com/piano-playing/rules-piano-fingering)
- [How to make smooth crossings on the keyboard](https://www.dummies.com/article/academics-the-arts/music/instruments/piano/how-to-make-smooth-crossings-on-the-keyboard-154168/)
