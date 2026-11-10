# Organiza (etapa 1: tarefas)

App pessoal em Expo (React Native) + Supabase. Esta etapa tem: login por e-mail, calendário colorido por dia,
metas com checkbox, horário opcional, hábitos diários, temporizador, quadro de avisos e gamificação.
A parte de gastos vem na próxima etapa.

## 1. Supabase (banco + login), uns 5 minutos

1. Crie uma conta grátis em https://supabase.com e um projeto novo.
2. Abra **SQL Editor > New query**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Em **Authentication > Providers > Email**, desligue **Confirm email** (app só pra você, assim o login funciona na hora).
4. Em **Project Settings > API**, copie a **Project URL** e a chave **anon public**.
5. Cole os dois valores em `src/lib/supabase.ts`.

## 2. Rodar no celular

Precisa do Node.js instalado no computador.

```bash
npm install
npx expo install --fix     # alinha as versões das bibliotecas com o Expo
npx expo start
```

Instale o app **Expo Go** no celular e escaneie o QR code (celular e PC na mesma rede Wi-Fi).

## 3. Gerar o APK para instalar de vez

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview
```

Antes, em `eas.json`, deixe o perfil `preview` com `"android": { "buildType": "apk" }`.
O build roda na nuvem e devolve um link para baixar o `.apk`.

## Como funciona

- **Calendário**: toque num dia para ver e adicionar metas. Dias passados ficam do vermelho (0%) ao verde (100%).
- **Meta com temporizador**: preencha "Temporizador (min)". O checkbox vira ⏱ e só conclui depois do tempo.
  O fim do tempo fica salvo no aparelho, então fechar o app não zera.
- **Repetir todo dia**: cria um hábito; as metas aparecem automaticamente nos próximos 60 dias.
- **Apagar**: segure uma meta.
- **Pontos**: +10 por meta, +5 se tiver temporizador, +20 por dia 100% cumprido. Sequência = dias perfeitos seguidos.
  Toque no card de nível para ver as conquistas.

## Estrutura

```
App.tsx                  login/sessão e abas
src/lib/api.ts           acesso ao Supabase
src/lib/gamification.ts  pontos, nível, sequência, conquistas, cor do dia
src/lib/timer.ts         temporizador persistente
src/screens/             AuthScreen, TasksScreen
src/components/          DayModal, NoticeBoard, StatsCard, TimerModal
supabase/schema.sql      tabelas e regras de segurança
```
