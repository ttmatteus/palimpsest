# Esteganografia de Piso Preto Isolado — `APEX`

Reconstrução matemática da imagem **`apex-stego.png`** a partir da sua foto original escura (sem negativo) para garantir que ela pareça intacta a olho nu e que, ao puxar a curva ou *Levels*/*Threshold*, **todo o resto suma e sobre literalmente apenas a palavra `APEX` limpa na tela**.

## Decisões Confirmadas & Recomendação

> [!IMPORTANT]
> Como você perguntou **qual é a melhor técnica** para sobrar apenas o `APEX`, a recomendação abaixo é o padrão mais confiável usado em ARGs profissionais com fotos granuladas (como Cicada 3301), pois elimina 100% do ruído na hora da revelação.

- **Confirmado — Aparência**: **Foto original escura**, sem negativo.
- **Confirmado — Posição e tamanho**: **Médio, em área limpa**, fácil de ler assim que revelar.
- **Recomendado — Técnica**: **Piso Preto Isolado (`0–4` vs. `10–255`)**, salvo em PNG sem perdas (`2304×1728`).
  - **Por que é superior a somar `+8` ou usar só contraste?** Porque na sua foto o grão varia de `0` a `200` em toda parte — qualquer soma comum se mistura ao ruído. Isolando uma faixa vazia exclusiva para o `APEX`, **nenhum pixel da foto original consegue competir com o texto** quando a jogadora puxa a curva.

---

## 1. Como a Matemática Funciona

```text
Escala de brilho dos pixels (0 = preto puro, 255 = branco puro)

  0 ── 4   │  5 ── 9   │  10 ─────────────────────────────── 255
 [ APEX ]  │  (vazio)  │    Toda a foto original remapeada
```

1. **Remapeamento invisível da foto inteira**: Todo pixel da foto original (`0–255`) é comprimido suavemente para `10–255`.
   - Diferença máxima: ~3,9% no preto profundo — **imperceptível a olho nu** em monitor comum ou celular.
   - Efeito prático: **não sobra nenhum pixel abaixo de `10`** em nenhum lugar da estrada, casas, árvores ou céu.
2. **Gravação isolada do `APEX`**:
   - Em uma área escura/limpa (ex.: faixa escura da mata/árvores acima do meio-direita, tamanho médio legível), os traços da palavra **`APEX`** são rebaixados exclusivamente para a faixa **`0–3`** (mantendo variação sutil para parecer sombra natural no grão em `1×`).
   - Como a faixa **`5–9`** fica completamente vazia entre o texto e a foto, **existe uma fronteira limpa de separação**.
3. **O que acontece ao revelar no Photopea / Photoshop / GIMP**:
   - Ao puxar o **ponto branco de *Levels*/*Curves*** até `~10` (ou aplicar *Threshold* em `6`), **100% da foto vira branco puro `#FFFFFF`** — zero grão, zero árvore, zero casa — **e sobra apenas o `APEX` em preto sólido, nítido e inconfundível**.
   - Funciona também se alguém **inverter** antes e puxar o ponto preto: vira **`APEX` branco puro sobre fundo preto sólido**.

---

## 2. Comparação Rápida de Alternativas

- **Piso Preto Isolado *(Recomendado)***: Invisível em `1×`, funciona direto em *Curves*, *Levels*, *Threshold* e *Exposure* no Photopea/Photoshop, **e isola 100% só o texto**.
- **Canal de cor único (ex.: só Vermelho)**: Funciona bem, mas exige abrir seletor de canais RGB ou Aperisolve; não aparece só puxando curvas normais.
- **Bit-plane LSB (`±1`)**: Invisível até mesmo matematicamente, mas **não aparece** em *Curves*/*Levels* — exige ferramenta externa dedicada (Aperisolve / StegSolve).

---

## 3. Experiência de Teste & Entrega

```text
┌──────────────────────────────────────────────────────────┐
│  Imagem Real: apex-stego.png (2304×1728, PNG sem perdas) │
│    • Normal (1×): foto escura idêntica à original        │
│    • Curva/Levels/Threshold puxados: SÓ "APEX" sobra     │
└────────────────────────────┬─────────────────────────────┘
                             │
                             ▼
┌──────────────────────────────────────────────────────────┐
│  Prévia na aba "apex"                                    │
│    • Slider real de Curvas/Levels (0 → 255)              │
│    • Botão "simulate reveal" (mostra só o APEX limpo)    │
│    • Botão "download png" (arquivo original para teste)  │
└──────────────────────────────────────────────────────────┘
```

- **Validação obrigatória antes de entregar**: Vou gerar e inspecionar visualmente lado a lado:
  1. A foto inteira em `1×` (confirmando que **`APEX` não vaza a olho nu**).
  2. O recorte simulando **Photopea *Levels* (`0–10 → 0–255`)** e ***Threshold*** (confirmando que **100% do cenário some e só o `APEX` fica nítido**).
- **Fases 01–04 preservadas**: Nenhuma fase existente será alterada até você dizer onde deseja encaixar esse PNG.
