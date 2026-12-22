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

## Configuração do Firebase e variáveis de ambiente

1. No [Firebase Console](https://console.firebase.google.com/), crie um projeto e adicione um **App da Web** (`</>`).
2. Copie as credenciais do objeto `firebaseConfig` (em **Configurações do projeto → Seus apps**).
3. Na raiz do projeto (mesmo nível do `package.json`), crie o arquivo **`.env.local`** a partir do `.env.example`:

   ```bash
   cp .env.example .env.local
   ```

4. Preencha o `.env.local` com as variáveis do seu projeto:

   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=sua_api_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=seu_projeto.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=seu_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=seu_projeto.firebasestorage.app
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=seu_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=seu_app_id
   ```

5. Em **Authentication → Método de login**, ative o provedor **Anônimo**.
6. Em **Firestore Database**, crie um banco de dados (ID padrão `(default)`).
7. Na aba **Regras** do Firestore, publique uma regra que permita leitura e escrita para usuários autenticados (exemplo para ambiente de teste/estudo):

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## Como rodar localmente

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Configure o `.env.local` conforme a seção anterior.
3. Inicie o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

4. Acesse `http://localhost:3000` no navegador.

## Como jogar em dois dispositivos diferentes (mesma rede Wi-Fi)

1. Inicie o servidor liberando o acesso pela rede local:

   ```bash
   npm run dev -- -H 0.0.0.0
   ```

2. Descubra o IP da máquina onde o servidor está rodando:
   - **Linux/macOS:** `hostname -I` (ou `ip -4 addr`)
   - **Windows:** `ipconfig` (procure por *Endereço IPv4*)

3. **Dispositivo 1 (Vermelho):** abra `http://localhost:3000` (ou `http://<SEU_IP>:3000`) e clique em **Criar Nova Sala**. Copie o código de 4 caracteres.
4. **Dispositivo 2 (Amarelo):** conectado ao mesmo Wi-Fi, abra `http://<SEU_IP>:3000` no navegador, digite o código da sala e clique em **Entrar na Sala**.

> **Teste rápido no mesmo computador:** use uma aba normal para o Jogador 1 e uma **aba anônima** (ou outro navegador) para o Jogador 2, pois abas normais do mesmo navegador compartilham o mesmo login anônimo do Firebase.