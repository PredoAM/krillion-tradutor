# Krillion Tradutor

Extensão do Chrome que traduz a **pergunta do dia** do [Krillion](https://krillion.io/) para o português e ajuda a traduzir as **suas respostas** para o inglês antes de enviar.

> Projeto não oficial, sem ligação com o Krillion. A extensão só traduz texto; quem responde é você.

*English: unofficial Chrome extension that shows Krillion's daily prompt in Portuguese and translates your Portuguese answers to English before you submit them.*

## Recursos

- **Pergunta traduzida:** uma barra no topo da tela mostra a pergunta atual em português e atualiza sozinha a cada nova pergunta.
- **Resposta traduzida sob demanda:** digite em português e aperte **Alt+T** (**Option+T** no Mac) ou clique no botão 🌐 acima do campo. Aperte Alt+T de novo para voltar ao original.
- **Você escolhe o que enviar:** **Enter** sempre envia exatamente o que está no campo, seja o texto original ou o traduzido.
- **Alternativas:** depois de traduzir, aparecem botões com o original, a tradução e sugestões do tradutor. Clique para trocar o texto do campo.
- **Glossário pessoal:** edite o campo à mão e clique em **💾 lembrar** para a extensão usar essa tradução nas próximas vezes (útil para nomes como "lobo guará" → "maned wolf").
- **📌 Marcar pergunta:** se a barra pegar o texto errado, clique no 📌 e depois no texto da pergunta. Shift+clique no 📌 volta ao modo automático.

## Instalação

1. Baixe ou clone este repositório.
2. Abra `chrome://extensions` e ative o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta do projeto (a que contém o `manifest.json`).
4. Abra o krillion.io.

## Como funciona

| Arquivo | Função |
| --- | --- |
| `manifest.json` | Configuração da extensão (Manifest V3). Só roda em `krillion.io`. |
| `content.js` | Interface (Shadow DOM, sem alterar o HTML do site), detecção da pergunta e atalhos de resposta. |
| `background.js` | Chama o serviço de tradução e devolve o texto e as alternativas. |

A pergunta é detectada por heurística (texto de maior fonte perto do campo de resposta) ou pelo seletor CSS que você marca com o 📌, salvo no `chrome.storage.local`.

## Limitações

- A tradução usa um endpoint **não oficial** do Google Tradutor, sem chave de API. Ele pode mudar ou parar de funcionar a qualquer momento.
- Tradutores automáticos erram nomes próprios e termos regionais. Confira o texto antes de enviar.
- A detecção automática da pergunta depende do layout do site. Se o Krillion mudar o HTML, use o 📌.

## Privacidade

O texto da pergunta e das respostas que você traduz é enviado ao Google Tradutor. O glossário e o seletor da pergunta ficam só no seu navegador. A extensão não coleta nem envia nenhum outro dado.
