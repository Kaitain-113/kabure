# Kaburé

Extensão Chrome para exportar a estante de livros do Skoob como CSV compatível com a importação do Maratona App.

## Desenvolvimento

```sh
npm install
npm test
npm run typecheck
npm run lint
npm run build
```

O `npm install` instala o hook `pre-commit`, que executa testes, lint, typecheck e build antes de cada commit.

Depois do build, carregue a pasta `dist/` em `chrome://extensions` usando o modo de desenvolvedor. Abra uma estante no Skoob, clique na extensão e inicie a exportação.

## Como funciona

- Após confirmação do usuário, lê temporariamente o `tokenClient` da aba ativa e o envia no cabeçalho de autorização à API autenticada do Skoob para consultar a estante.
- Busca ISBNs em lotes de até 10 páginas em paralelo, aguardando 400 ms entre os lotes.
- Procura ISBN-13 e ISBN-10/ASIN primeiro em `<span>`, depois em JSON-LD e por último no HTML bruto.
- Gera as 24 colunas CSV do Maratona, normalizando status e datas. Falhas de identificadores são informadas sem interromper a exportação. O botão de download só é habilitado após a conclusão.
- Executa a exportação em um documento offscreen, permitindo fechar o popup sem interromper a tarefa. O progresso e o cancelamento ficam disponíveis ao reabrir o popup.
- A tarefa não é retomada se o Chrome fechar ou a extensão for desativada.

As requisições ao Skoob são feitas diretamente pelo navegador usando a sessão existente do usuário. O token e os dados da estante não são enviados ao desenvolvedor do Kaburé nem a servidores próprios; o token é enviado ao Skoob para autenticar a consulta. A extensão não mantém armazenamento persistente desses dados. Consulte a [Política de Privacidade](src/extension/public/privacy-policy.html) antes de publicar a extensão e hospede-a em uma URL pública para cadastrá-la no painel da Chrome Web Store.