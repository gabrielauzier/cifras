"""Carimba a versão de cada arquivo no index.html, para o navegador não misturar
versões.

O site é servido pelo GitHub Pages, que manda o navegador guardar cada arquivo
por dez minutos. Sem isso, logo depois de uma publicação o navegador pode usar
um index.html guardado e um app.js novo (ou o contrário), e a página quebra até
o cache vencer.

A solução é o endereço de cada arquivo carregar a sua própria versão
(`app.js?v=1a2b3c4d`, as oito primeiras letras do hash do conteúdo). Assim cada
index.html aponta sempre para os arquivos daquela versão, e o navegador só
baixa de novo o que mudou de verdade: os bancos de som, que pesam alguns
megabytes e quase nunca mudam, continuam vindo do cache.

Rode antes de cada commit, da pasta do site:

    python ferramentas/versionar.py            # carimba
    python ferramentas/versionar.py --conferir  # só avisa se está desatualizado

Os arquivos carregados por JavaScript (os bancos de som) não aparecem no HTML;
as versões deles vão para `window.VERSOES`, que os carregadores consultam.
"""

import argparse
import hashlib
import re
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
INDEX = SITE / "index.html"

# Carregados por JavaScript, não pelo HTML: a versão vai para window.VERSOES.
POR_JAVASCRIPT = ["sons/piano.js", "sons/violao.js", "sons/violao-aco.js"]

REFERENCIA = re.compile(r'(?P<atributo>\bsrc|\bhref)="(?P<caminho>[^"?#]+)(?:\?v=[0-9a-f]+)?"')
BLOCO = re.compile(
    r"(?P<antes>  <!-- Versões dos arquivos.*?\n  <script>\n)"
    r".*?"
    r"(?P<depois>\n  </script>)",
    re.DOTALL,
)


def versao(caminho: Path) -> str:
    """As oito primeiras letras do hash do conteúdo: muda só quando o arquivo muda."""
    return hashlib.sha1(caminho.read_bytes()).hexdigest()[:8]


def carimbar(texto: str) -> tuple[str, list[str]]:
    mudancas: list[str] = []

    def trocar(achado: re.Match) -> str:
        caminho = achado.group("caminho")
        arquivo = SITE / caminho
        # Endereços de fora, âncoras e arquivos que não existem ficam como estão.
        if caminho.startswith(("http", "//", "data:", "mailto:")) or not arquivo.is_file():
            return achado.group(0)
        nova = versao(arquivo)
        if achado.group(0) != f'{achado.group("atributo")}="{caminho}?v={nova}"':
            mudancas.append(caminho)
        return f'{achado.group("atributo")}="{caminho}?v={nova}"'

    texto = REFERENCIA.sub(trocar, texto)

    linhas = []
    for caminho in POR_JAVASCRIPT:
        arquivo = SITE / caminho
        if arquivo.is_file():
            linhas.append(f'      "{caminho}": "{versao(arquivo)}"')
    bloco = (
        "    window.VERSOES = {\n"
        + ",\n".join(linhas)
        + "\n    };\n"
        "    // Os carregadores dos bancos de som pedem o endereço por aqui.\n"
        "    window.comVersao = function (caminho) {\n"
        "      return window.VERSOES[caminho] ? caminho + '?v=' + window.VERSOES[caminho] : caminho;\n"
        "    };"
    )

    achado = BLOCO.search(texto)
    if not achado:
        print("erro: o bloco window.VERSOES não está no index.html", file=sys.stderr)
        raise SystemExit(1)
    if achado.group(0) != achado.group("antes") + bloco + achado.group("depois"):
        mudancas.extend(POR_JAVASCRIPT)
    texto = texto[: achado.start()] + achado.group("antes") + bloco + achado.group("depois") + texto[achado.end() :]

    return texto, mudancas


def main() -> int:
    argumentos = argparse.ArgumentParser(description=__doc__)
    argumentos.add_argument("--conferir", action="store_true", help="não grava; sai com erro se faltar carimbar")
    opcoes = argumentos.parse_args()

    antigo = INDEX.read_text(encoding="utf-8")
    novo, mudancas = carimbar(antigo)

    if not mudancas:
        print("index.html já está carimbado.")
        return 0

    nomes = ", ".join(sorted(set(mudancas)))
    if opcoes.conferir:
        print(f"falta carimbar: {nomes}", file=sys.stderr)
        return 1

    INDEX.write_bytes(novo.encode("utf-8"))
    print(f"carimbado: {nomes}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
