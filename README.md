# Leitor NF-e — ICMS (React + Vite)

Aplicação simples para ler XMLs de NF-e, extrair valores de ICMS (normal e monofásico retido), mostrar um resumo e exportar para planilha Excel.

Principais recursos
- Upload de vários arquivos XML (drag & drop ou seleção)
- Parser de XML para extrair itens e valores `vICMS` / `vICMSMonoRet`
- Resumo por nota fiscal e totais agregados
- Destaque de itens/Notas com ICMS Monofásico Retido
- Exportação para Excel (`xlsx`)

Pré-requisitos
- Node.js 18+ e npm ou yarn
- Conexão com internet para instalar dependências

Instalação
1. Clone o repositório ou baixe os arquivos.
2. No diretório do projeto, instale dependências:

```bash
npm install
# ou
yarn install
```

Scripts úteis
- `npm run dev` — inicia o servidor de desenvolvimento (Vite)
- `npm run build` — gera build de produção
- `npm run preview` — pré-visualiza o build
- `npm run lint` — roda o ESLint

Uso
1. Abra `http://localhost:5173` (Vite mostrará a URL) após `npm run dev`.
2. Arraste e solte ou clique na área de upload para selecionar arquivos `.xml`.
3. Clique em `Processar XMLs` para extrair os valores.
4. Revise o resumo e os cards por nota; marque notas como concluídas quando conferidas.
5. Se desejar, clique em `Exportar Planilha` para baixar `icms_export.xlsx` com os dados.

Estrutura do projeto (resumo)
- `src/App.jsx` — componente principal com UI e lógica de parsing
- `src/index.css` — import do Tailwind (estilos)
- `package.json` — scripts e dependências

Dependências importantes
- `react`, `react-dom` — UI
- `vite` — bundler e dev server
- `tailwindcss` — utilitários de estilo (já referenciado em `index.css`)
- `xlsx` — exportação para Excel
- `react-icons` — ícones da interface

Dicas e troubleshooting
- Se o upload não funcionar, verifique se os arquivos têm extensão `.xml` e se o conteúdo é texto válido.
- Erros de CORS não são esperados localmente com Vite; em produção, hospede os arquivos ou faça upload via backend.
- Se a formatação de números estiver estranha, verifique a localidade do sistema; o app usa `toLocaleString('pt-BR')` para formatação.

Como contribuir
- Abra uma issue descrevendo a sugestão ou correção.
- Envie pull requests com mudanças pequenas e descritas no título/descrição.

Licença
Este repositório contém código de exemplo — adapte conforme necessário para uso comercial. Sem licença explícita definida.

Contato
Se precisar de ajuda para estilar a UI, adicionar recursos ou integrar com backend, me avise que posso ajudar a implementar.
