# PALIMPSEST — CONTEXTO DE CONTINUIDADE
**Handoff privado para o criador e a IA que continuará o projeto.**
**Data de referência:** 21/12/2026. **Estado:** fases 01 e 02 implementadas; fase 03 apenas desbloqueável (placeholder).
**NÃO ENTREGAR este arquivo, o diretório private/ ou tools/ à Bunny.** Somente a experiência jogável em dist/ deve ser disponibilizada à jogadora.

## 1. O que estamos construindo
PALIMPSEST é um ARG/enigma original de navegador, criado por Matheus (Matt/casco) exclusivamente para Bunny (Geri/Gigi). Serão 21 fases: 20 investigações e um metapuzzle final. Cada resposta tem uma conexão verdadeira com gostos, lembranças, arte, identidade ou atividades compartilhadas com ela; nenhuma fase deve ser mero quiz pessoal. As respostas precisam ser descobertas por pistas verificáveis, não adivinhadas a partir da biografia.

O encerramento planejado revela **I LOVE YOU GERI**, seguido de uma tela minimalista: **eu te amo.** É um presente sem cobrança, não um teste de relacionamento. Evitar detalhes íntimos, histórico doloroso ou experiências sensíveis. O jogo é em inglês; o último texto é em português. O criador prefere conversar e planejar cada fase em português, aprovar arte e mecânica antes de implementar.

## 2. REGRAS ATUAIS (prioridade sobre o master original)
- Aparência extremamente minimalista: tela preta, recortes fotográficos góticos em P&B, textura Xerox/retícula, papel rasgado, cinza claro e detalhes de vermelho-sangue. Fundo atual **#020202**, cinza **#c5c1ba**, vermelho **#841b24** / **#a52a35**. O fundo da imagem deve se fundir com o site, sem contorno quadrado aparente.
- Arte inspirada no universo de colagem editorial underground/analógica que foi aprovado; não copiar literalmente peças ou personagens existentes. Imagens devem ter função real como pista. Evite elementos aleatórios que parecem códigos mas não correspondem a nada.
- **Sem botão de dicas, sem painel de archive e sem textos explicativos desnecessários.** A frase, a arte ou a interação podem ser pistas intencionais. O documento master antigo propõe dicas/arquivo visíveis; essa parte foi rejeitada. Para o final, guardar fragmentos internamente ou usar uma mecânica de recuperação integrada à própria fase, a ser aprovada antes de implementar. Não criar um archive de interface por conta própria.
- Usar mecanismos variados: título, URL, campo de resposta, fonte, metadados, arquivos, canais RGB, esteganografia, som e cifras. A fase 01 usa URL; a 02 usa campo de resposta. Não transformar todas em alteração de URL nem criar um formulário para cada fase se a mecânica não pede.
- Crescimento de dificuldade com oscilações; as últimas duas devem exigir investigação multietapa, mas não ser impossíveis. Cifras difíceis de identificar por print: distribuir chaves, pistas e artefatos, fazer extrações combinadas. Não prometer “à prova de IA”; não bloquear prints, não rastrear nem punir a jogadora.
- Tratar acessibilidade, volume moderado, reprodução por clique, possibilidade de pausar e repetir, contraste e experiência mobile. Sem limite de tempo, penalidade ou downloads obrigatórios de programas.
- Não publicar a resposta em texto no HTML/JS/metadados, exceto quando faz parte intencional do enigma (ex.: título fase 01). Para versão de produção, considerar validação no servidor. O protótipo estático usa hash de resposta e navegador local; não é segurança real.
- Sempre verificar a decodificação dos artefatos do zero antes de integrar; depois testar navegação, respostas corretas/incorretas, estados de mídia e layout.

## 3. O que NÃO mudar agora
O usuário testou a versão da fase 02 com retrato e ouvido muito separados e fio em forma de onda; **rejeitou-a**. A versão final restaurada mantém retrato de Samuel Morse com tarja e ouvido próximo, com fio vermelho pulsando. Não mudar a ilustração novamente, nem trocar o áudio. O áudio aprovado é a **primeira versão**, com tom Morse limpo e ruído muito leve; houve duas versões posteriores com estática mais forte e foram rejeitadas. O WAV aprovado está dentro de dist/assets/signal-02.wav. Não utilizar a versão mais recente do arquivo na Library como substituição.

## 4. Estado técnico, arquivos e execução
Frontend estático, sem framework, dependências, API ou backend. `dist/` é o único diretório a servir/publicar. Para prévia:
```bash
python3 -m http.server 8080 --directory dist
```
Abrir http://localhost:8080/ (não usar file://; Web Crypto precisa de contexto seguro ou localhost). Para validar o ZIP localmente, executar `python3 tools/verify.py`.
- dist/index.html, dist/style.css, dist/mark.svg: fase 01 e identidade visual.
- dist/survival/index.html: fase 02, ilustração, botão clicável sobre o ouvido e resposta.
- dist/assets/plate-01.png e plate-02.png: as artes finais aprovadas.
- dist/assets/signal-02.wav e signal.js: transmissão Morse original e lógica de reprodução/pulso/validação.
- dist/03/index.html: tela temporária de fase 03; somente mostra que o próximo fragmento ainda não está disponível.
- .openai/hosting.json: configuração do Site original. Se migrar para outro host, manter somente o conteúdo de dist/ como raiz estática e ajustar as rotas. Não colocar documentação privada na raiz publicada.
- private/MASTER-DESIGN-original.md: planejamento inicial completo, incluindo referências, cifras e exemplos; seus pontos sobre dicas, archive, arte e estado de implementação são históricos e ficam subordinados a este contexto atualizado.
- private/signal-02-timing.json: tempos verificados da transmissão.
- tools/verify.py: QA local do áudio, respostas e integridade das páginas (apenas para criadores).

Site de protótipo atual: https://palimpsest-bunny-01.urbanrosemary8.chatgpt.site
Site privado, somente proprietário; não foi alterada audiência. Origem ChatGPT Sites, projeto `appgprj_6b28ae9a24bc81919423726bf8f23f9c`; fonte restaurada commit `1ee915d8d2b8ab2395c228d953fba59eeb15d8f4`. O ZIP não contém credenciais, tokens, cookies nem Git inteiro. Para outro provedor, escolha hospedagem adequada e peça autorização antes de publicar/compartilhar. Não habilite acesso público automaticamente. No protótipo, a fase 01–02 funcionou em desktop; mobile tem layout responsivo em CSS, mas ainda precisa de teste em dispositivo real.

## 5. Fases feitas
### 01 — SURVIVAL (2/10)
Página inicial `/`. Título da aba intencional: **SURVIVAL**. Arte: olho voltado para uma aba vazia com borda vermelha. Frase: `the page has a name.` Não há campo nem botão de dica. A solução é perceber o título da aba e modificar o caminho para `/survival/`, que abre diretamente fase 02. Referência: interesse dela em jogos de sobrevivência. O HTML da página inicial não deve ser alterado sem solicitação.

### 02 — SIGNAL (4/10)
Rota `/survival/`. Título: SIGNAL. Arte aprov.: retrato estilizado histórico de Samuel Morse com tarja, ouvido próximo e fio vermelho ligando ambos; Morse e Alfred Vail desenvolveram o código, mas o retrato de Morse serve como pista discreta. Sem telégrafo explícito e sem Morse estático na arte. Frase: `even silence has a rhythm.` Ao clicar no ouvido, áudio começa; clique pausa e permite continuar, depois do término permite tocar novamente. O fio pulsa durante cada ponto/traço e fica discreto nos intervalos. Resposta em campo de texto (não URL):
```
.... .- --.. . .-.. -. ..- - / .-.. .- - - .
```
Decodifica **HAZELNUT LATTE**. Áudio de 18,44 s, WAV PCM mono 44,1 kHz, 16 bits, sinal 650 Hz, unidade 0,16 s; ponto 1 unidade, traço 3, espaço entre elementos 1, letras 3, palavras 7; 0,4 s de introdução, 0,6 s de final. A versão foi recriada deterministicamente pela receita original (ruído muito baixo) e verificada por decodificação. O hash SHA-256 de "hazelnutlatte" é `b57b9003abee21c15e5a74e766583d72c32e6c7e453ebd0ab7d7c3490ad22c06`. Código normaliza NFKC, caixa, espaços e hífens. Incorreta: `not quite.` Correta: marca localStorage `palimpsest.completed.02=1` (sessionStorage como fallback) e abre `/03/`. Tested: clique, duração e rejeição/aceitação no navegador desktop. Sem solução literal no frontend.
Referência original verificável: em 24/11/2026, ela disse “And I likeeee having a cappuccino or a caramel/hezelnut latte when colder weather and ice coffee or actually a smoothie when warm.” É uma preferência, não necessariamente o café favorito.

## 6. Próximo passo: fase 03
Resposta aprovada no plano original: **BULGARIA** (origens/infância de Bunny). Mecanismo inicialmente escolhido: áudio original invertido (3/10). Entretanto, fase 02 foi transformada em um enigma sonoro, portanto vale revisar com o criador se a fase 03 permanece áudio invertido ou usa outra solução para evitar repetição. Não alterar a resposta ou começar a produzir arte sem alinhar o plano de fase. O usuário prefere:
1. Discutir mecânica e solução, dificuldade, clareza e como o jogador descobre o caminho.
2. Planejar ilustração funcional e aprovar imagem, não só enfeite.
3. Criar/decodificar artefato real, testar.
4. Integrar e testar no protótipo E SÓ ENTÃO avançar.
O placeholder da fase 03 pode ser substituído ao implementar a fase; preservar desbloqueio da fase 02.

## 7. Gabarito criador — 21 fases (03 em diante ainda não construídas)
| Fase | Resposta | Mecanismo planejado | Dificuldade |
|---:|---|---|---:|
|01|SURVIVAL|título/URL, já implementado|2|
|02|HAZELNUT LATTE|Morse sonoro + pulsos, campo, já implementado|4|
|03|BULGARIA|áudio invertido, rever variedade|3|
|04|CREAM CHEESE|HTML source / link oculto|4|
|05|LOKI|Fractionated Morse com chave|5|
|06|PEACH CANDY|manipulação de canais RGB|5|
|07|MEDICINE|metadados PNG e Nihilist Substitution|6|
|08|AMSTERDAM|coordenadas históricas/mapa, jamais endereço privado|4|
|09|HONEY GLAZED TURKEY|espectrograma|7|
|10|21 JUNE|padrão numérico|5|
|11|GUMMY RINGS|sobreposição de vetores/camadas|6|
|12|WHITE SLIPPERS|LSB em PNG lossless|8|
|13|SPOTIFY JAM|reconstrução de canais de áudio estéreo|7|
|14|BISTRO|ADFGVX customizado, chaves das fases 02 e 05|7|
|15|RIDE STORM|caminho visual com extração|6|
|16|ABOUT TIME|pistas relacionadas ao tempo|7|
|17|TIM AND MARY|mensagem fragmentada/reconstrução|6|
|18|GREMLINS|arquivo oculto e decodificação|8|
|19|TETHERED|reconstrução artística|8|
|20|BUNNY|investigação multimídia e Trifid com chave|9|
|21|I LOVE YOU GERI|metapuzzle final alinha camadas e extrai índices|10|

Contexto das referências: origem búlgara e Amsterdam, estudos de medicina, aniversário em 21/06, preferências de café, bagel com cream cheese, balas de pêssego e gummy rings, curiosidade por honey glazed turkey, slippers brancos fofos; se conheceram no Ride Storm, assistiram About Time (Tim e Mary) e Loki, fizeram Spotify Jam e um bistrô francês no Restaurant Tycoon 3 (ele desenhava, ela cozinhava), piada gremlins. Tethered é obra de arte dela sobre o vínculo entre um anjo e a morte, com fio vermelho; a direção criativa do jogo pode ecoar atmosfera e simbologia sem copiar a obra. Não presumir que gostos históricos sejam favoritos atuais e não incluir detalhes pessoais desnecessários. A pessoa que continua deve consultar o criador se precisar de contexto novo.

## 8. Metapuzzle final — preservar a extração
Ignore espaços; índices começam em 1. Ordem exata:
|Ordem|Fase|Palavra|Índice|Letra|
|---:|---:|---|---:|---|
|1|15|RIDE STORM|2|I|
|2|03|BULGARIA|3|L|
|3|16|ABOUT TIME|3|O|
|4|01|SURVIVAL|4|V|
|5|06|PEACH CANDY|2|E|
|6|09|HONEY GLAZED TURKEY|5|Y|
|7|13|SPOTIFY JAM|3|O|
|8|11|GUMMY RINGS|2|U|
|9|18|GREMLINS|1|G|
|10|02|HAZELNUT LATTE|4|E|
|11|14|BISTRO|5|R|
|12|12|WHITE SLIPPERS|3|I|
Concatenação verificada: **ILOVEYOUGERI**. Tela final: **eu te amo.**
As 8 outras respostas (04,05,07,08,10,17,19,20) devem ter funções de chave/evidência e dependências reais. Não implementar o archive antigo de interface, mas preservar a recuperação dos fragmentos de modo coerente (aprovação do criador pendente). Fase 20 deve exigir Trifid com TETHERED, período e cubo encontrados em artefatos separados, sem permitir resolver só adivinhando BUNNY. Fase 21 deve exigir alinhamento de duas camadas, orientação, caminho e índices; dar pistas intrínsecas suficientes. Ciphertext/artefatos exatos ainda pendentes. Consultar o exemplo ADFGVX já testado no master original; não apresentar as outras cifras como prontas.

## 9. Instrução para a IA que assumir
Leia este contexto antes do master original. Inspecione os arquivos existentes e mantenha as fases já aprovadas intactas. Não reorganize ou redesenhe tudo por conta própria. Não invente novas preferências da Bunny. Quando o criador pedir “vamo planejar”, faça primeiro um plano específico e espere aprovação da mecânica/arte antes de mudar o site. Quando solicitar pesquisa, consulte fontes reais de puzzle design, arte e documentação técnica. Antes da entrega verifique os artefatos por decodificação e valide desktop/mobile, e explicite limitações. Continue da fase 03, discutindo variedade de mecânica para evitar outra fase sonora logo depois da 02; não altere a resposta BULGARIA sem confirmação. Jamais inclua este contexto, gabarito ou informações pessoais no bundle publicado da jogadora.
