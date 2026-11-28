# Abertura de Baús para Valor Idle

Extensão não oficial que automatiza a abertura de baús no [Valor Idle](https://valoridle.com.br/) por meio de um painel integrado ao jogo.

![Capa da extensão Abertura de Baús para Valor Idle](docs/images/capa.png)

## Recursos

- Abertura automática de baús com opção de iniciar e parar.
- Modo **Abrir todos** para percorrer todos os tipos disponíveis.
- Animações puladas para agilizar o processo.
- Intervalo configurável entre aberturas.
- Parada automática e fechamento do modal quando os baús terminam.
- Painel compacto, móvel e recolhível.
- Preferências e posição do painel salvas entre sessões.

![Painel da extensão ao lado do modal de baú](docs/images/painel.png)

## Instalação

1. Baixe este repositório em **Code → Download ZIP** e extraia os arquivos.
2. Abra `chrome://extensions` no Chrome ou `edge://extensions` no Edge.
3. Ative o **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta extraída que contém o arquivo `manifest.json`.
6. Abra ou recarregue a página do Valor Idle.

## Como usar

1. Abra a área de baús no jogo e defina o intervalo desejado em milissegundos. O padrão é `500 ms`.
2. Escolha um modo:
   - **Iniciar:** com a janela de um baú aberta, abre todos os baús daquele tipo.
   - **Abrir todos:** entra na aba **Baús** se necessário, abre cada tipo disponível, fecha o modal e avança para o próximo automaticamente.
3. Use **Parar** para interromper a automação sem fechar o modal.

Você pode arrastar o painel pelo cabeçalho e usar o botão `−` para recolhê-lo. Mantenha a aba do jogo aberta durante a automação.

## Atualização

Substitua os arquivos da instalação pela nova versão, clique em **Recarregar** na página de extensões do navegador e atualize a página do jogo.

## Privacidade

A extensão não coleta nem transmite dados pessoais, informações da conta ou do inventário. As preferências são armazenadas apenas no navegador.

## Contribuição

Sugestões e melhorias são bem-vindas. Abra uma [issue](https://github.com/PacLucas/valor-idle-auto-bau/issues) ou envie um pull request.

## Licença

Distribuído sob a [licença MIT](LICENSE).
