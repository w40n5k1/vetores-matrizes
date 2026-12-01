<!-- By Bruno Mota - METAbio -->
# Matrizes e Vetores no plano

Página interativa sobre a ação de uma matriz real 2 × 2 sobre um vetor do plano: |*u*⟩ = *A*|*v*⟩, com o vetor
escrito na base |*x*⟩, |*y*⟩. Ela mostra, lado a lado, |*v*⟩ como soma de *v*ₓ|*x*⟩ e *v*ᵧ|*y*⟩ e |*u*⟩ como soma
de *v*ₓ*A*|*x*⟩ e *v*ᵧ*A*|*y*⟩: cada coeficiente do vetor multiplica a coluna correspondente da matriz. Feita no
mesmo modelo da página [Osciladores](https://github.com/w40n5k1/Osciladores).

Para usar, abra `index.html` no navegador, com a pasta inteira ao lado dele. Não há nada a instalar e a página
funciona sem internet.

## O que a página mostra

- ***A*|*v*⟩ = |*u*⟩** (no alto, à esquerda): a equação, com um quadro para cada coeficiente. Os quatro quadros
  de *A* e os dois de |*v*⟩ podem ser editados de duas maneiras. Digitando: o quadro aceita vírgula ou ponto
  decimal e frações como `1/2`, e as setas do teclado mudam o valor em passos de 0,1 (de 1, com Shift).
  Arrastando a pequena barra vertical que fica dentro do quadro: o valor varia 0,02 por pixel percorrido para
  cima ou para baixo (cinco vezes mais com Shift), em centésimos, e se prende aos múltiplos de 0,5 quando passa
  a menos de 0,03 deles. A marca da barra mostra onde o valor está entre −4 e 4. Sobre cada coluna está o vetor
  cujos coeficientes ela guarda; ao lado de cada linha, o vetor de base que esses coeficientes multiplicam.
  Cores: azul para o que pertence a |*x*⟩ (a primeira coluna de *A* e *v*ₓ, que a multiplica), laranja para o
  que pertence a |*y*⟩, verde para |*u*⟩; as mesmas cores valem nas fórmulas e nos planos.
- **Menu e botão** (sob a equação): o menu de matrizes, com as barras dos parâmetros da matriz escolhida, quando
  ela tem algum (o ângulo de uma rotação, por exemplo); mexer num quadro de *A* passa o menu para «Matriz
  livre». O botão «usar |*u*⟩ como novo |*v*⟩» serve para aplicar a mesma matriz outra vez ou, trocando de
  matriz entre uma aplicação e a outra, duas matrizes em sequência.
- **Fórmulas** (à esquerda): |*v*⟩ na base; *A*|*x*⟩ e *A*|*y*⟩; e |*u*⟩ termo a termo, isto é, *v*ₓ vezes a
  primeira coluna mais *v*ᵧ vezes a segunda, e a soma.
- **O vetor |*v*⟩** (painel do meio): os vetores de base (setas largas e claras), os dois termos *v*ₓ|*x*⟩ e
  *v*ᵧ|*y*⟩ postos um depois do outro, e |*v*⟩. Arrastar no plano escolhe |*v*⟩ em passos de 0,1; perto de um
  valor inteiro a ponta da seta se prende a ele. Com o foco no plano, as setas do teclado movem a ponta.
- **O vetor |*u*⟩ = *A*|*v*⟩** (painel da direita): o mesmo desenho, com as colunas *A*|*x*⟩ e *A*|*y*⟩ no lugar
  dos vetores de base. As linhas finas mostram para onde *A* leva as linhas da grade do outro plano. Com a
  opção «repetir |*v*⟩», que abre desligada, uma seta tracejada repete |*v*⟩ neste plano, para comparação. Sob o plano, os comprimentos de |*v*⟩ e de |*u*⟩ e o ângulo de |*v*⟩
  até |*u*⟩ (positivo no sentido anti-horário); quando |*u*⟩ está na reta de |*v*⟩, aparece também o número *c*
  tal que |*u*⟩ = *c*|*v*⟩.

- **Autovetores** (opção «mostrar os autovetores de *A*», sob o menu): os vetores que a matriz mantém na própria
  reta. No plano de |*v*⟩ aparecem os autovetores |*e*ᵢ⟩, de comprimento 1; no de |*u*⟩, as suas imagens
  *A*|*e*ᵢ⟩ = λᵢ|*e*ᵢ⟩; nas fórmulas, os autovalores λᵢ e os coeficientes de cada autovetor. Uma matriz pode ter duas
  retas de autovetores, uma só (o cisalhamento), todas (os múltiplos da identidade) ou nenhuma (as rotações, cujos
  autovalores não são reais), e a página diz qual é o caso. Quando a matriz é auto-adjunta, os dois autovetores
  são perpendiculares e têm um ponto na ponta, que pode ser arrastado: no plano de |*v*⟩ os dois giram juntos (de
  grau em grau, prendendo-se aos múltiplos de 15°); no plano de |*u*⟩ cada autovalor aumenta ou diminui ao longo
  da sua reta (em passos de 0,1, prendendo-se aos inteiros). A matriz é refeita a partir deles, e o menu passa a
  «Matriz livre».

Os dois planos têm a mesma escala nos dois eixos e a mesma escala entre si, escolhida pelos botões ±3, ±6 e ±12.
Para uma reflexão ou uma projeção do menu, a reta tracejada é a reta da reflexão ou da projeção.

Os números mostrados são arredondados para três casas decimais; as contas são feitas com os valores sem
arredondamento.

## Modelo

    |v⟩ = v_x |x⟩ + v_y |y⟩
    A|x⟩ = A_xx |x⟩ + A_yx |y⟩          A|y⟩ = A_xy |x⟩ + A_yy |y⟩
    |u⟩ = A|v⟩ = v_x A|x⟩ + v_y A|y⟩

Os coeficientes de *A*|*x*⟩ formam a primeira coluna da tabela de *A*, e os de *A*|*y*⟩, a segunda. A última linha
vale porque *A* é linear.

Matrizes do menu, com ângulos em graus contados no sentido anti-horário a partir de |*x*⟩:

| grupo | matrizes |
|---|---|
| Básicas | identidade; matriz nula; *c* vezes a identidade; escalas *a* em *x* e *d* em *y* |
| Reflexões | no eixo *x*, no eixo *y*, na reta *y* = *x*, e na reta de ângulo φ: (cos 2φ, sen 2φ; sen 2φ, −cos 2φ) |
| Projeções | no eixo *x*, no eixo *y*, e na reta de ângulo φ: (cos² φ, cos φ sen φ; cos φ sen φ, sen² φ) |
| Outras auto-adjuntas | (2, 1; 1, 2), (1, 2; 2, 1) e (2, 2; 2, −1); e a matriz de autovalores λ₁, λ₂ com o primeiro autovetor no ângulo φ: (λ₁ cos² φ + λ₂ sen² φ, (λ₁ − λ₂) sen φ cos φ; (λ₁ − λ₂) sen φ cos φ, λ₁ sen² φ + λ₂ cos² φ) |
| Rotações | de 90°, de 180°, de um ângulo θ: (cos θ, −sen θ; sen θ, cos θ); a rotação linearizada (1, −θ; θ, 1), com θ em radianos, que é a identidade mais θ vezes a rotação de 90° (o gerador das rotações) e difere da rotação de θ só em segunda ordem; e *r* vezes a rotação de θ, que é a matriz (*a*, −*b*; *b*, *a*) do número complexo *a* + i*b* = *r* e^(iθ) |
| Outras | cisalhamento (1, *k*; 0, 1); colunas paralelas (2, 1; 2, 1) |

Uma matriz está escrita aqui linha por linha, com as linhas separadas por ponto e vírgula. Todas as matrizes dos
quatro primeiros grupos são simétricas (*A*_xy = *A*_yx), que é o que torna auto-adjunta uma matriz real escrita
numa base de vetores perpendiculares e de comprimento 1.

Os senos e cossenos das famílias são arredondados na décima segunda casa, para que cos 90° seja 0 e cos 60°
seja 0,5.

## Arquivos

    index.html              a página
    css/estilo.css          estilo: o de Osciladores, sem o que esta página não usa, mais a tabela da matriz
    js/matriz.js            o modelo: A|v>, colunas e termos, autovalores e autovetores, famílias de matrizes, o menu (MENU)
    js/formulas.js          vetor, colunas e resultado em LaTeX; formatação dos números
    js/controles.js         barra deslizante com marcas: cópia de js/controles.js de Osciladores
    js/quadros.js           os quadros da equação: campo de número com uma pequena barra vertical
    js/graficos.js          os dois planos (canvas) e a colocação dos rótulos das setas
    js/app.js               controles, estado e desenho: o ponto de partida para mudar a página
    tests/teste_matriz.js   testes do modelo e das fórmulas
    vendor/katex/           KaTeX 0.16.11 (fórmulas), incluído para a página funcionar sem internet

Para acrescentar uma matriz ao menu, basta uma linha em `MENU`, em `js/matriz.js`: nome, parâmetros (se houver)
e a função que dá a matriz. As escalas dos planos (`SCALES`), o passo de |*v*⟩ sob o ponteiro (`STEP`) e o que a
página mostra ao abrir (`START`) estão no início de `js/app.js`; a sensibilidade da barra dos quadros (`RATE`) e
o seu passo (`GRID`), no início de `js/quadros.js`.

## Testes

    node tests/teste_matriz.js

a partir da pasta do projeto. Precisa apenas do node. Os testes verificam que: *A*|*v*⟩ é
a soma dos dois termos desenhados, e *A* é linear; as rotações conservam comprimentos, giram todo vetor do ângulo
dado e se compõem somando ângulos; uma reflexão desfaz a si mesma, mantém os vetores da sua reta e inverte os
perpendiculares a ela, e duas reflexões compõem uma rotação; uma projeção aplicada duas vezes dá o mesmo que
uma, e as projeções em duas retas perpendiculares somam a identidade; as matrizes de números complexos se
multiplicam como os números; a inversa só deixa de existir quando as colunas são paralelas; os autovetores
satisfazem *A*|*e*⟩ = λ|*e*⟩, e uma matriz simétrica é refeita a partir dos seus autovalores e autovetores; cada matriz do menu
é o que o seu nome diz, em toda a faixa dos seus parâmetros; os números digitados são lidos como descrito
acima; a barra de um quadro leva o valor aonde o texto acima diz; e todas as fórmulas da página são LaTeX
válido para o KaTeX.

Os testes cobrem o modelo, as fórmulas e a conta da barra dos quadros. A página em si (planos, quadros, menu)
não tem testes automáticos.

## Licença

MIT (ver `LICENSE`). Bruno Mota, metaBIO, Instituto de Física, UFRJ. O KaTeX tem licença própria, em
`vendor/katex/LICENSE`.
