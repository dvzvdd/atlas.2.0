# Atlas — plataforma de estudos

Projeto estático em HTML, CSS e JavaScript, com quatro bancos JSON e armazenamento local no navegador.

## Conteúdo
- Front End — 100 questões
- Lógica e Programação — 100 questões
- Física — 100 questões
- Matemática — 100 questões

Cada questão contém enunciado, alternativas, gabarito, explicação e módulo conforme o material de estudo de origem.

## Como executar
1. Extraia o ZIP.
2. Abra a pasta `Atlas_Estudos` no Visual Studio Code.
3. Abra `index.html` com a extensão **Live Server**.
4. Acesse o endereço local que o VS Code abrir.

É necessário usar Live Server (ou outro servidor estático local) porque o navegador carrega os arquivos JSON com `fetch`. Não abra pelo caminho `file://`.

## Recursos
- Seleção de matéria.
- Navegação numerada entre as questões.
- Correção imediata com explicação.
- Histórico por questão; respostas ficam bloqueadas após o envio. A opção de refazer só aparece depois de responder às 100 questões da matéria.
- Aba **Meus erros**, com questões erradas separadas por matéria, resposta marcada, gabarito e explicação.
- Filtros para visualizar todas as matérias ou uma matéria específica.
- Média geral e por matéria.
- Desempenho por módulo.
- Apagar todo o progresso.
- Exportar e importar backup JSON.
- Layout responsivo para desktop, ultrawide, notebook, tablet e celular.

## Persistência
As respostas são gravadas no `localStorage` do navegador. Continuam salvas depois de fechar o navegador e desligar o computador, desde que os dados do site não sejam apagados e que seja usado o mesmo navegador/perfil.

Para proteção adicional, use **Exportar backup**. O arquivo JSON pode ser importado posteriormente pelo botão **Importar backup**. O armazenamento local não sincroniza automaticamente entre dispositivos.

## Arquivos
- `index.html`: estrutura do site.
- `css/app.css`: estilo e responsividade.
- `js/app.js`: navegação, correção, métricas e persistência.
- `data/frontend.json`, `data/logic.json`, `data/physics.json`, `data/math.json`: bancos de questões.

## Observação
O site não envia suas respostas para nenhum servidor. Todo o progresso fica no navegador.
