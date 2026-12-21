# Lig 4 (Connect Four) Multiplayer

Implementação web do jogo de tabuleiro **Lig 4** para 2 jogadores humanos em dispositivos ou sessões distintas, com sincronização em tempo real, detecção automática de vitória/empate e placar persistente por sala.

## Funcionalidades

- Tabuleiro 7x6 (42 espaços) com regras clássicas de gravidade das fichas.
- Criação de salas com código de 4 caracteres e entrada por código.
- Sincronização em tempo real entre dois jogadores (Vermelho e Amarelo) com controle de turno.
- Detecção automática de vitória (horizontal, vertical e diagonal) e empate.
- Placar acumulando vitórias de cada jogador e empates, com opções de **Nova Partida** e **Zerar Placar**.
- Autenticação anônima automática (não exige cadastro de usuário).

## Ferramentas e Tecnologias

- **Next.js** (App Router) com **React**
- **TypeScript**
- **Tailwind CSS** (estilização básica e minimalista)
- **Firebase Authentication** (login anônimo)
- **Firebase Firestore** (banco de dados em tempo real com transações)

## Pré-requisitos

- **Node.js** (versão 18 ou superior recomendada)
- **npm** (já vem junto com o Node.js)
- Uma conta e um projeto criado no **Firebase Console**

## Configuração do Firebase

1. No [Firebase Console](https://console.firebase.google.com/), crie um projeto e adicione um **App da Web** (`</>`).
2. Em **Authentication → Método de login**, ative o provedor **Anônimo**.
3. Em **Firestore Database**, crie um banco de dados (ID padrão `(default)`).
4. Na aba **Regras** do Firestore, publique uma regra que permita leitura e escrita para usuários autenticados (exemplo para ambiente de teste/estudo):

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}