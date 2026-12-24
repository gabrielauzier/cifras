# Cifras

Site para estudar música em dois instrumentos:

- **Violão:** cifra, diagramas de acorde e tablatura em uma linha contínua, que rola na horizontal.
- **Teclado:** as notas descem até um teclado fixo, com som, e o site sugere o dedo de cada nota.

Site publicado: https://gabrielauzier.github.io/cifras/

## Como usar

Abra o `index.html` no navegador. Não há instalação, dependências nem etapa de build: é HTML, CSS e JavaScript puros. Só as fontes vêm do Google Fonts.

- Escolha a música no seletor do topo.
- No violão, a roda do mouse rola a página na horizontal, e o botão "Rolagem" abre a rolagem automática.
- O alternador do topo mostra só os instrumentos que a música tem, e some quando ela tem um só.
- O teclado e a voz não têm barra de controles: a posição é um fio no alto do palco, o transporte é a pílula flutuante, e cada ajuste fica junto do que ele muda — oitava e timbre da guia ao lado da régua de alturas, acompanhamento na faixa dele, modo e dedo sugerido ao pé do teclado desenhado.
- Com a música andando e ninguém mexendo no mouse, esses controles somem depois de 2,6 s e a tela fica inteira para as notas. Qualquer movimento, toque, tecla ou pausa traz todos de volta; o fio da posição nunca sai.
- O **?** do topo abre o "Saiba mais" da tela em que você está: como ler, como navegar, a legenda das cores e os créditos dos sons.

O endereço guarda a música e o instrumento, por exemplo `#all-of-me/teclado`. Sem o instrumento, abre no primeiro que a música tem: `#here-without-you` no violão, `#canto-aquecimento-1` no teclado.

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | Estrutura da página |
| `style.css` | Visual, com cores e medidas em variáveis no início |
| `app.js` | Tela de violão, seletor de música e rolagem automática |
| `acordes.js` | Dicionário de formas de acorde para os diagramas |
| `teclado.js` | Tela de teclado: notas descendo, som e mãos |
| `dedilhado.js` | Cálculo do dedo sugerido para cada nota |
| `partitura.js` | Modo partitura da tela de teclado |
| `notacao.js` | Conversão das notas para notação e exportação em MusicXML |
| `sons/` | Gravações de piano, carregadas quando o som é ligado |
| `musicas/` | Um arquivo por música e por instrumento |
| `pesquisa/` | Material de base sobre dedilhado de teclado |
| `ferramentas/` | Scripts de manutenção do site |

## Antes de publicar

Rode `python ferramentas/versionar.py` da pasta do site e inclua o `index.html` no commit.

O GitHub Pages manda o navegador guardar cada arquivo por dez minutos. Sem isso, logo depois de
uma publicação o navegador pode juntar um `index.html` guardado com um `app.js` novo (ou o
contrário) e a página quebra até o cache vencer. O script carimba em cada endereço do
`index.html` as oito primeiras letras do hash do arquivo (`app.js?v=1a2b3c4d`), de modo que cada
página sempre carrega os arquivos da sua própria versão e o navegador só baixa de novo o que
mudou: os bancos de som de `sons/`, que pesam alguns megabytes, continuam vindo do cache. Esses
são carregados por JavaScript, então a versão deles vai em `window.VERSOES`, no começo do
`index.html`.

Para só conferir, sem gravar: `python ferramentas/versionar.py --conferir`.

## Letras

As letras das músicas não estão neste repositório: são protegidas por direito autoral. Os versos aparecem só com os acordes.

Para estudar com a letra no seu computador, preencha o segundo texto de cada verso nos arquivos de `musicas/`:

```js
['D                            A', 'a letra deste verso entra aqui'],
```

O primeiro texto é a linha de acordes, e a posição de cada acorde indica em que ponto da letra ele entra.

## Adicionar uma música

- **Violão:** copie um arquivo de `musicas/`, troque os dados e inclua o `<script>` dele no `index.html`. O formato está explicado no começo de `musicas/ressuscita-me.js`.
- **Violão com som:** se as frases com tablatura tiverem `ritmo` (quantas semicolcheias cada coluna dura) e a música tiver `andamento`, a reprodução toca as notas com timbre de violão de nylon e muda a cor de cada número enquanto ele soa. Em Ressuscita-me, o ritmo foi medido na videoaula e é aproximado. O controle tem um botão que troca o timbre entre nylon e aço. O som fica em `violao.js` e as gravações em `sons/violao.js` (nylon) e `sons/violao-aco.js` (aço), ambas do FluidR3_GM, CC BY 3.0.
- **Voz:** o formato está explicado no começo de `musicas/ressuscita-me-voz.js`. Cada nota é escrita como `início:duração:nota[:sílaba]`, em segundos e número MIDI; um til (`~`) no lugar da sílaba marca uma ligadura, isto é, uma nota que continua a sílaba da anterior. A tela fica em `voz.js`: as notas passam na horizontal, na linha da sua altura, e uma guia sintetizada toca a melodia. A melodia de Ressuscita-me foi extraída por programa e ainda não foi conferida de ouvido. O campo `acompanhamento` da voz diz de onde vem o backing track, e o seletor Acompanhamento escolhe entre o que houver, sempre com volume próprio:

```js
acompanhamento: {
  teclado: { inicio: -6.33, passo: 0.2379, transpor: 1 },   // a versão de teclado da mesma música
  gravado: { audio: "ressuscita-me-acomp.m4a", audioInicio: 0 }   // a própria gravação, sem o canto
}
```

- **`teclado`** diz como a versão de teclado se encaixa nesta gravação: o instante do compasso 1, a duração do passo e a transposição para o tom da voz. O teclado toca com som de piano e aparece em uma faixa abaixo da grade; no modo de edição, vai para o fundo da grade da voz, em roxo, com cada nota preenchendo a linha da sua altura, na oitava mais próxima do que a voz canta naquele instante.
- **`gravado`** é um arquivo de áudio com a própria gravação de onde a melodia saiu, sem o canto. Como é a mesma execução, ele anda junto com a melodia sem nenhum encaixe a medir, e por isso não tem notas para desenhar: a faixa fica com um recado no lugar das barras. Como a voz original, a gravação tem direito autoral e não vai para este repositório, então o campo só existe nas versões servidas no computador.

Encaixar uma versão notada de **outra** execução é o caminho mais frágil dos dois: duas gravações têm rubatos diferentes, e um encaixe linear (início + passo) não acompanha isso. Quando o áudio da gravação estiver à mão, prefira `gravado`.
- **Editar a voz:** na tela de voz, o botão Editar permite corrigir a melodia no próprio diagrama: escolher uma nota, arrastar para mudar o tempo e a altura, esticar pela ponta direita, criar com dois cliques no vazio, excluir, trocar a sílaba e ligar à nota anterior, com desfazer. Acima das linhas de altura há a linha Letra, em que cada nota aparece de novo como uma ficha com a sílaba, todas na mesma altura; clicar na ficha escolhe a nota. As alterações ficam guardadas no navegador até você baixar o arquivo corrigido (`musicas/<id>-voz.js`) e colocá-lo no repositório.
- **Teclado:** o formato está explicado no começo de `musicas/all-of-me-teclado.js`. Cada nota é escrita como `passo:notas:duração`, em um texto por compasso.
- **Exercícios de canto:** os seis de `musicas/canto-agudos-teclado.js` usam o mesmo formato de teclado, com uma diferença: o compasso não tem 4 tempos, tem o tanto de tempos que a repetição dura, e um passo é um tempo. Assim cada compasso é uma repetição do exercício e o número do compasso é o número da repetição. A tônica sobe um semitom por compasso até o topo e desce pelo mesmo caminho, então a armadura é 0 e cada nota leva o próprio acidente. São exercícios, não músicas: não têm violão, e `#canto-aquecimento-1` abre no teclado. Em `musicas/canto-agudos-voz.js` está o que se canta, com a própria versão de teclado como acompanhamento: ele toca o acorde e, junto com quem canta, o desenho, como o professor faz no vídeo. Como os dois arquivos saem da mesma grade, o encaixe é exato — `inicio: 0`, `passo` igual a um tempo e `transpor: 0`.

## Sobre o dedilhado

O dedo sugerido segue o modelo ergonômico de Parncutt e colegas (1997), com extensões próprias para a mão esquerda e para notas tocadas juntas. É uma sugestão: pianistas experientes divergem entre si. Os detalhes estão em `pesquisa/dedilhado-teclado.md` e no começo de `dedilhado.js`.

## Origem do material

- O som de piano vem do banco FluidR3_GM, na versão convertida pelo projeto [MIDI.js Soundfonts](https://github.com/gleitz/midi-js-soundfonts), de Benjamin Gleitzman. Os sons são distribuídos sob a licença [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/us/).
- Os arranjos de violão seguem as videoaulas do Cifra Club.
- As notas de teclado de All of Me foram extraídas do tutorial do canal PHianonize.
- Os exercícios de canto saíram da aula "Como melhorar meus agudos? Aula COMPLETA E GRATUITA de Canto (versão Masculina)", do canal Raphael Begosso. As notas foram lidas quadro a quadro do teclado que o vídeo mostra na tela, não do áudio; a aula transcrita e o que ficou incerto estão no second-brain, em `resources/musica/como-melhorar-meus-agudos-aula-de-canto-voz-masculina/`. A melodia da voz deles é o desenho do exercício, igual ao que o teclado toca na mão direita, não uma transcrição do canto do professor: ninguém analisou o áudio.

## Voz original

Na tela de voz, o seletor "Guia" escolhe o som que acompanha a melodia: sintetizado, guia suave ou
a voz original da gravação. A voz original também é protegida por direito autoral, então o áudio não
fica neste repositório e a opção não aparece no site publicado. Ela aparece quando o arquivo de voz
da música diz onde está o áudio (`audio: "<id>-voz.m4a"` e, se preciso, `audioInicio`, o instante da
melodia em que o áudio começa) e o arquivo está ao lado dele, como nas versões com letra servidas no
computador.
