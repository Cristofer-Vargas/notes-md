## [2.0.1](https://github.com/Cristofer-Vargas/notes-md/compare/v2.0.0...v2.0.1) (2026-12-10)


### Correções

* personalização de espaçamento de paragrafos atingem todos os paragrafos agora ([](https://github.com/Cristofer-Vargas/notes-md/commit/ae2e91f06d689a1a13cb95056bc2a09c096f5203))

# [2.0.0](https://github.com/Cristofer-Vargas/notes-md/compare/v1.9.0...v2.0.0) (2026-12-03)


### Desempenho

* melhorando a tela de login para ser a primeira a abrir e carregar o restante posteriormente ([](https://github.com/Cristofer-Vargas/notes-md/commit/86277d9aa9428bd35a1868f445c9fe88ef609e84))


### Novos Recursos

* **pomodoro:** removendo funcionalidade de pomodoro e conteúdos relacionados ([](https://github.com/Cristofer-Vargas/notes-md/commit/4610fd53c0de0adff6631386395ec7817284faf8))


### BREAKING CHANGE

* **pomodoro:** pomodoro

# [1.9.0](https://github.com/Cristofer-Vargas/notes-md/compare/v1.8.0...v1.9.0) (2026-12-02)


### Correções

* ajuste da posição do botão de mostrar painel direito que ficava por cima do botao da janela ([](https://github.com/Cristofer-Vargas/notes-md/commit/0c99343e0680ddc096fdc9962e20894543599b4d))
* ajuste de sobreposição da barra de ferramentas com divisório de janelas quando dividida ([](https://github.com/Cristofer-Vargas/notes-md/commit/301bd0fff30f64cba3dff9ae00bb2e8ad795f582))
* barra de rolagem não interefe no tamanho da nota ([](https://github.com/Cristofer-Vargas/notes-md/commit/68f5b73db01503b63364d63a4a261649a08d067d))


### Desempenho

* pdf Viewer agora salva a posição da ultima vez que o app foi fechado ([](https://github.com/Cristofer-Vargas/notes-md/commit/95d07f159f722793e640def50cbb80b6bc8b8b73))


### Novos Recursos

* leitor de pdf nativo dentro da guia no app ([](https://github.com/Cristofer-Vargas/notes-md/commit/881e24aa88a86977c08693b6c99cbd61f57dcde4))
* **workspace:** reorganizar a janela e o fluxo de inicialização ([](https://github.com/Cristofer-Vargas/notes-md/commit/f0c4381468235c581cd222f7469236b34810fbae))

# [1.8.0](https://github.com/Cristofer-Vargas/notes-md/compare/v1.7.0...v1.8.0) (2026-11-30)


### Correções

* ajustado contador de palavras no editor que para de contar ao mudar a visualização ([](https://github.com/Cristofer-Vargas/notes-md/commit/67a4e2a2778896e1794463b42c8ab6133b00e9b3))
* realocando ferramenta de adição de observação na nota ([](https://github.com/Cristofer-Vargas/notes-md/commit/7fe10e75a93d16704d8c7e7bfa8c72cc8dff93fa))


### Novos Recursos

* adicionado sistema de ícones com font awesome ([](https://github.com/Cristofer-Vargas/notes-md/commit/accd5324fcfbeb48258b24a9b5050c16933dbfdd))
* marca texto tem opção de cor automática que muda conforme o tema atual ([](https://github.com/Cristofer-Vargas/notes-md/commit/36438ef3ea541d28aad60be31ad7eaaba0ea4376))

# [1.7.0](https://github.com/Cristofer-Vargas/notes-md/compare/v1.6.0...v1.7.0) (2026-11-26)


### Correções

* ajustado a formatação de marca texto que ficava grudada com o texto seguinte ([](https://github.com/Cristofer-Vargas/notes-md/commit/1027c1ec083c221eca48ff36edbedc8259c98c47))
* **audio:** corrigido a montagem do audio com bloco em buffer ([](https://github.com/Cristofer-Vargas/notes-md/commit/c9df8c8b241c6df340021730f2f68baaa24d3cb8))
* janelas divididas são ajustadas para salvar normalmente na sessão ([](https://github.com/Cristofer-Vargas/notes-md/commit/8e66d409f7eebf6dbfcc986d8ccee80611c00d34))
* wikilinks mencionados pelo autocomplete inline tambem sugerem wikilinks sem notas criadas ([](https://github.com/Cristofer-Vargas/notes-md/commit/f593422b35eb54c9e4b2c88affccb490a0431533))


### Documentação

* **readme:** atualizando documentações gerais e README ([](https://github.com/Cristofer-Vargas/notes-md/commit/ab6e111f19b8abd218215e42468e597781c04c97)), closes [#2](https://github.com/Cristofer-Vargas/notes-md/issues/2)


### Novos Recursos

* atalho de marca texto e configuravel nas configurações ([](https://github.com/Cristofer-Vargas/notes-md/commit/26b148d974d75321c3571d98b63170f06b6cf934))
* possibilidade de inserção de áudios gravados dentro das notas com vinculação do cofre ([](https://github.com/Cristofer-Vargas/notes-md/commit/35d75a8bd532bfae99f544f2e589ea7e03913264))

# [1.6.0](https://github.com/Cristofer-Vargas/notes-md/compare/v1.5.1...v1.6.0) (2026-11-24)


### Correções

* alternância para Markdown puro salva o estado dos títulos recolhidos ([](https://github.com/Cristofer-Vargas/notes-md/commit/568d951bb001097700508cdd09ac34e75e41b637))
* ao copiar um texto de nota, o texto copiado sera puro inves de formatado em md ([](https://github.com/Cristofer-Vargas/notes-md/commit/c81728cd3aa689c117355e01522e0007d25a4208))
* corrigido a manipulação das janelas que não aconteciam o esperado ([](https://github.com/Cristofer-Vargas/notes-md/commit/394d1970549ef2ead0a6e9a0669bfd65b3b75d0a))
* ctrl+Tab agora alterna entre a guia atual e a última guia acessada no painel ativo ([](https://github.com/Cristofer-Vargas/notes-md/commit/9fefce1324bcceb58c030cf401a235b8dd349703))
* o título da nota agora quebra linhas automaticamente quando excede a largura disponível ([](https://github.com/Cristofer-Vargas/notes-md/commit/bf9e1971089ff728c8445e5ea587535d021e676b))


### Novos Recursos

* possibilidade de escolher estilo de fonte para as notas a partir das fontes do sistema ([](https://github.com/Cristofer-Vargas/notes-md/commit/4f2bfad78718f69769b9b03ded761260d6108d33))

## [1.5.1](https://github.com/Cristofer-Vargas/notes-md/compare/v1.5.0...v1.5.1) (2026-11-24)


### Correções

* ajustando inserção de nova linha após uma lista ([](https://github.com/Cristofer-Vargas/notes-md/commit/4f41c862c4a1de780ecc6b5270a4d07fc67f4131))

# [1.5.0](https://github.com/Cristofer-Vargas/notes-md/compare/v1.4.2...v1.5.0) (2026-11-24)


### Correções

* a memoria da sessão agora guarda a escolha do usuário em colapsar ou não as observações ([](https://github.com/Cristofer-Vargas/notes-md/commit/a85f9e53d7462120cc3cc6c9f4778458279f826e))
* ajustando subtitulos e observações colapsadas com a opção também de colapsar através de ubotão ([](https://github.com/Cristofer-Vargas/notes-md/commit/6e30ffd520e67dcbb0c33c6cb74552fb0077438e))


### Novos Recursos

* adicionando opção de configurar estilo destacado de titulos e subtitulos ([](https://github.com/Cristofer-Vargas/notes-md/commit/cda8a53ed84df111d97e6756a0689127dd463540))

## [1.4.2](https://github.com/Cristofer-Vargas/notes-md/compare/v1.4.1...v1.4.2) (2026-11-23)


### Correções

* ajustando bug com o cursor que ainda persistia mesmo ultimos ajustes ([](https://github.com/Cristofer-Vargas/notes-md/commit/376f25d17b643b9ccda5dac830fd73f1a0edcaee)), closes [#1](https://github.com/Cristofer-Vargas/notes-md/issues/1)

## [1.4.1](https://github.com/Cristofer-Vargas/notes-md/compare/v1.4.0...v1.4.1) (2026-11-23)


### Correções

* correção do problema com o cursor que perdia o foco no documento ([](https://github.com/Cristofer-Vargas/notes-md/commit/fdc8c78ef571d0ff565122f12c512a623aba8daf)), closes [#1](https://github.com/Cristofer-Vargas/notes-md/issues/1)

# [1.4.0](https://github.com/Cristofer-Vargas/notes-md/compare/v1.3.0...v1.4.0) (2026-11-23)


### Novos Recursos

* adicionando funcionalidade de Observações para sessões nas notas ([](https://github.com/Cristofer-Vargas/notes-md/commit/768f15c4665e9a7801151e46031c1a155187f2ad))

# [1.3.0](https://github.com/Cristofer-Vargas/notes-md/compare/v1.2.0...v1.3.0) (2026-11-22)


### Novos Recursos

* adicionando possibilidade de personalizar alguns espaçamentos nas notas ([](https://github.com/Cristofer-Vargas/notes-md/commit/933108fe9ec36f412fd2999bf11f473955533c53))

# [1.2.0](https://github.com/Cristofer-Vargas/notes-md/compare/v1.1.0...v1.2.0) (2026-11-15)


### Correções

* movimentação de blocos com ctrl conseguem separar items de listas para fora do titulo superior ([](https://github.com/Cristofer-Vargas/notes-md/commit/ee0cc50d608d25468f0996922e2c385e52231e78))
* transição de guias com renderizações mermaid flickando ([](https://github.com/Cristofer-Vargas/notes-md/commit/3a88d56cc1d6773fb93a019c48679133438cd3ba))


### Novos Recursos

* agora é possivel pesquisar por palavras em todo cofre e conteúdos dentro de notas ([](https://github.com/Cristofer-Vargas/notes-md/commit/92e5200749515a1ef4e93917012eabd5bdc51870))
* ao pesquisar por arquivos rápidos agora tem opções de autocomplete ao buscar e criar notas ([](https://github.com/Cristofer-Vargas/notes-md/commit/0590e2c2b639427fc93c33ea5ba05f94e5111195))
* movimentações de blocos de textos com atalhos igual no VS Code, possibilitando duplicações ([](https://github.com/Cristofer-Vargas/notes-md/commit/c987cde78552558b89fc6b60a65d3a61b5f34ffd))
* **pomodoro:** agora ações oriundas do pomodoro emitem sons de notificação ([](https://github.com/Cristofer-Vargas/notes-md/commit/b78b4f5824a38d84f20cb022ecd4b04705f35cb7))
* **pomodoro:** agora é possível fechar o painel clicando fora do mesmo ([](https://github.com/Cristofer-Vargas/notes-md/commit/0939587c02179a499c9cb8f9baddf4b1cd054c05))
* sumário agora segue o tópico onde o cursor esta posicionado na nota ([](https://github.com/Cristofer-Vargas/notes-md/commit/1bb5c166270482f86a686510eb8343e0732799f5))
* titulos pode ser recolhidos, escondendo o conteudo contido sem replicar para sub titulos ([](https://github.com/Cristofer-Vargas/notes-md/commit/d3fd96e49eeecf3c89fec28a56b3a2fd4e91d3ca))

# [1.1.0](https://github.com/Cristofer-Vargas/notes-md/compare/v1.0.0...v1.1.0) (2026-11-14)


### Correções

* ajuste de saida de estilo inline ao editar texto na nota ([](https://github.com/Cristofer-Vargas/notes-md/commit/01de088b71146c84ebbe90f289974680538f4f37))


### Novos Recursos

* feature de Inline Tool, que formata com atalhos do teclado ex.: shift + * = negrito ([](https://github.com/Cristofer-Vargas/notes-md/commit/abe992bbc491f1fc805d574bad045515959dec3a))
* **notification:** sistema global de notificações, pomodoro agora notifica conquistas alcançadas ([](https://github.com/Cristofer-Vargas/notes-md/commit/fd8b4d50c28b0f0d39e91a98add519ca2d2790b3))
* **pomodoro:** adicionado progresso de xp e conquista, possibilitando infinito acumulo de xp ([](https://github.com/Cristofer-Vargas/notes-md/commit/1370be7c7607febf4e2d3f37daa645077a1ec7b3))
* **pomodoro:** adicionando constelação vinculado a xp de pomodoros e modo debug para ambiente dev ([](https://github.com/Cristofer-Vargas/notes-md/commit/ffc2c19c620f8a627297ebde5f9bd52edec3022b))
* **pomodoro:** implementando sistema de pomodoro com timer, sessões e estatisticas ([](https://github.com/Cristofer-Vargas/notes-md/commit/ec4ad100422d0b39e926b32f9c0b0bbad2bd305f))

# [1.0.0](https://github.com/Cristofer-Vargas/notes-md/compare/v0.2.0-alpha.4...v1.0.0) (2026-11-13)

Primeiro lançamento estável do Notes-MD.

### Destaques

* Interface renovada, com temas, identidade visual e configurações simplificadas.
* Explorador e menus de contexto com navegação por teclado, além de criação e renomeação rápidas de notas.
* Editor Markdown visual com blocos de código, diagramas Mermaid e links entre notas.
* Espaço de trabalho com abas e painéis divididos, corretor ortográfico e integração opcional com Discord.
* Instalador e versão portátil para Windows, com atualizações estáveis.

# [0.2.0-alpha.4](https://github.com/Cristofer-Vargas/notes-md/compare/v0.2.0-alpha.3...v0.2.0-alpha.4) (2026-11-13)

### Correções

* **code-block:** solucionando bug de preview e code block do mermaid ([c2429d3](https://github.com/Cristofer-Vargas/notes-md/commit/c2429d311a6af989851849de5ba0e2f9b31d7b8f))

# [0.2.0-alpha.3](https://github.com/Cristofer-Vargas/notes-md/compare/v0.2.0-alpha.2...v0.2.0-alpha.3) (2026-11-13)


### Novos Recursos

* **loading:** tela de carregamento estilo Discord e a configuração de instalação automática ([](https://github.com/Cristofer-Vargas/notes-md/commit/f89f140fcfd8de80cc056810f5de8f46ce2ae374))

# [0.2.0-alpha.2](https://github.com/Cristofer-Vargas/notes-md/compare/v0.2.0-alpha.1...v0.2.0-alpha.2) (2026-11-13)


### Correções

* **ci:** atualizar versao do node para 22 no workflow do github actions ([](https://github.com/Cristofer-Vargas/notes-md/commit/14f77e6abd3ba85b6433bfd26c3b1dc47a49b397))
* **ci:** compatibilizar preset do release-notes-generator ([](https://github.com/Cristofer-Vargas/notes-md/commit/5f97efdb010385b6404665d5dc7b0474ecc4c260))
* **markdown:** ajuste no Markdown para renderizar mermaid e wikilinks uniformes ([](https://github.com/Cristofer-Vargas/notes-md/commit/18eababcbb911b77b509821e61aa985a30ab4958))
* **update-service:** ajustando sincronização de update do app ([](https://github.com/Cristofer-Vargas/notes-md/commit/7b4ac2c6352dc44cb64cb05c9fa28d85d097e657))


### Documentação

* **canvas:** adicionar ilustracoes conceituais da interface e split panes ([](https://github.com/Cristofer-Vargas/notes-md/commit/2b09951b48ae5ef359e33e7fbe2d29a10bdac2c8))
* **canvas:** planejar arquitetura e especificacao do canvas infinito estilo obsidian ([](https://github.com/Cristofer-Vargas/notes-md/commit/c02bdf62a5dbbf27aed31de2f5c15743a5ae7869))


### Novos Recursos

* **branding:** adicionar icones minimalistas, logos e guia para o discord developer portal ([](https://github.com/Cristofer-Vargas/notes-md/commit/c292103108b99f6fdfd3af308e73f8d6a31456cb))
* **branding:** definir icone oficial em png transparente e integrar as janelas do electron ([](https://github.com/Cristofer-Vargas/notes-md/commit/ba114d460225a7bd93ef644a48f7e625812a0fac))
* **integrations:** implementar discord rich presence e verificador ortografico aprimorado ([](https://github.com/Cristofer-Vargas/notes-md/commit/b4850e9390e2717fc94accbe55ccfcd7a7276247))
* **settings:** sincronizar configuracoes do discord presence na janela independente ([](https://github.com/Cristofer-Vargas/notes-md/commit/4efd77f3cefc2b8b737058fa821b627c10ef4f70))
* **ui:** implementar janelas modais flutuantes e redimensionaveis e otimizar recuo na barra lateral ([](https://github.com/Cristofer-Vargas/notes-md/commit/dfbd8a55e73492fb4a3222d8f0f14d022f0743e3))
* **windows:** implementar janelas nativas independentes para imagens e configuracoes ([](https://github.com/Cristofer-Vargas/notes-md/commit/bdf7ada44257f1784afd0f27f10463aad74b3146))
