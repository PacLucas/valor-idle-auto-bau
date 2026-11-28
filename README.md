# Valor Idle - Abertura de Baús

Extensão local para navegadores Chromium que adiciona um painel ao Valor Idle para automatizar a abertura de baús. Usa Manifest V3, não possui dependências e não precisa de build.

## Recursos

- Painel compacto com o visual do jogo.
- Início e parada manual da automação.
- Intervalo mínimo configurável entre aberturas.
- Clique automático no baú para pular a animação.
- Detecção do fim dos baús e fechamento automático do modal.
- Painel móvel e recolhível.
- Intervalo e posição do painel salvos localmente.
- Execução somente nas páginas HTTPS do Valor Idle.

## Instalação

1. Extraia os arquivos, caso estejam em um ZIP.
2. Abra `chrome://extensions` no Chrome. No Edge, use `edge://extensions`.
3. Ative **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta `valor-idle-auto-bau`, que contém o arquivo `manifest.json`.
6. Abra ou recarregue a página do Valor Idle.

O painel aparece automaticamente em `valoridle.com`, `valoridle.com.br` e seus subdomínios. Não é necessário clicar no ícone da extensão.

## Uso

1. Abra a janela de um baú no jogo.
2. Defina o intervalo mínimo entre aberturas em milissegundos. O valor `500` é o padrão; valores menores dependem da resposta do servidor.
3. Clique em **Iniciar**.
4. Use **Parar** para interromper sem fechar o modal.
5. Arraste o cabeçalho para mover o painel ou use `−` para recolhê-lo.

Quando os baús terminam, a automação para e fecha o modal usando o botão **Fechar**. Também existem limites de segurança: 15 segundos de espera pelo próximo botão e 2.000 aberturas por execução.

Recarregar a página interrompe a automação. Para melhor desempenho, mantenha a aba visível, já que o navegador pode reduzir a velocidade de temporizadores em abas ocultas.

## Atualização

Para atualizar uma instalação existente, substitua os arquivos da pasta, abra a página de extensões, clique em **Recarregar** na extensão e atualize a página do jogo.

## Privacidade e segurança

- `storage` é a única permissão de API listada em `permissions`, usada para salvar o intervalo e a posição do painel. O acesso às páginas é limitado aos domínios HTTPS do Valor Idle declarados no manifest.
- Nenhum dado pessoal, inventário ou informação de conta é coletado ou transmitido.
- A extensão não faz requisições próprias a servidores e não carrega código remoto.
- Toda a automação está em `content.js` e utiliza os mesmos botões disponíveis na interface do jogo.

## Compatibilidade

A automação depende da estrutura atual da interface do Valor Idle. Atualizações no site podem exigir ajustes nos seletores de `content.js`.
