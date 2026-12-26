<h1 align="center">CentralizaAI</h1>

<p align="center"><strong>Suas anotações e suas finanças em um só lugar.</strong></p>

<p align="center">
  <a href="https://github.com/phdeperon/CentralizaAI/releases"><img src="https://img.shields.io/badge/vers%C3%A3o-v1.1-ff6b00" alt="Versão v1.1"></a>
  <img src="https://img.shields.io/badge/TypeScript-17181c?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Next.js-17181c?logo=nextdotjs&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/SQLite-17181c?logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/Electron-17181c?logo=electron&logoColor=white" alt="Electron">
</p>

<p align="center"><img src="docs/inicio.jpg" alt="Tela inicial com saldo da conta, próximas contas, últimas anotações e total investido, com dados de exemplo" width="800"></p>

## Sobre

O CentralizaAI é um aplicativo de uso individual que reúne a vida financeira e a base de conhecimento de uma pessoa. O objetivo é substituir planilhas, blocos de notas e aplicativos separados por um único espaço, com os dados guardados no próprio computador.

## O que ele reúne

### Início

Saldo da conta, resultado do mês, próximas contas, anotações recentes e total investido em uma tela só.

### Meu Financeiro

- **Lançamentos:** entradas e saídas com busca, ordenação por valor, atalhos de período e calendário próprio.
- **Saldo da conta:** parte do valor informado e acompanha as entradas e saídas dos dias seguintes.
- **Contas a pagar:** vencimentos, parcelamento em até 12x e o total a pagar em cada mês ou período.
- **Minhas assinaturas:** preço, próxima renovação e custo por mês, com o logo encontrado pelo nome.
- **Investimentos:** quantia investida e valor atual.
- **Extratos em PDF:** leitura por IA, revisão antes de salvar e conferência com os saldos do banco.
- **Relatórios:** gastos por categoria e comparação entre meses.

### Meu Hub

- **Anotações:** em Markdown, organizadas em pastas e tags, ligadas entre si e exibidas em um mapa. A folha tem cara de caderno, com escolha de fonte e tamanho.
- **Meus Perfumes:** a coleção com foto e preço. A foto é encontrada pelo nome ou enviada do computador.

## Como a IA participa

- O Gemini lê o extrato e sugere os lançamentos. Nada é salvo sem revisão e confirmação.
- Nos relatórios, o sistema faz as contas e a IA só explica os números.

## Privacidade

- As finanças e as anotações (`Minhas Anotações`) ficam em pastas do próprio usuário, fora do repositório e do instalador.
- O extrato só é enviado à IA depois de uma autorização explícita.
- A explicação do relatório, feita só a pedido, usa os totais por mês e por categoria, sem as descrições dos lançamentos.
- A busca de fotos e logos envia só o nome digitado: perfumes à Época Cosméticos e ao Open Beauty Facts, assinaturas à App Store.
- A chave da API fica no servidor local e nunca chega ao navegador.

## Programa para Windows

O CentralizaAI também é distribuído como um instalador `.exe`, com janela própria e o banco SQLite já embutido. O servidor atende só o próprio computador, e os dados continuam no lugar quando o programa é atualizado ou removido.

## Arquitetura

O código é dividido em módulos (`financeiro`, `cerebro`, `perfumes`, `hub`, `inicio` e `apresentacao`). Os que têm regras próprias seguem a Clean Architecture, com as dependências sempre apontando para o domínio:

```text
interface e infraestrutura → aplicacao → dominio
```

Um teste automatizado verifica essas fronteiras.

## Branches

- **`main`:** versões publicadas.
- **`dev`:** desenvolvimento do dia a dia.
