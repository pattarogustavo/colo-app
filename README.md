# Cetrus: Gestação e Bebê

App para gestantes e mães de recém-nascidos. Mesma base do Valura:
Expo (SDK 53) + expo-router, Supabase (auth, banco e Storage), RevenueCat e
i18n com português primeiro.

> Nome do app: Cetrus. O slug do Expo continua `colo` (ligado ao projeto no expo.dev). Para renomear, troque `src/config/brand.ts` e os campos
> `name`, `slug`, `scheme`, `bundleIdentifier` e `package` em `app.json`.

## O que tem na versão 1

| Aba | O que faz |
| --- | --- |
| Início | Semanas de gestação, exames para agora, bebês, pedidos de acesso pendentes, atalhos |
| Exames | Exames do pré-natal por trimestre com "feito", lembrete mensal no celular |
| Cofre | Fotos e PDFs de exames e documentos, por gestação ou por bebê; indica o que veio do médico |
| Bebê | Peso, altura e perímetro cefálico, gráfico com curva da OMS, testes do recém-nascido e vacinas |
| Médicos | Lista de profissionais recomendados com busca, filtros e contato |

Compartilhamento com médicos: a mãe tem um código de 6 letras. O médico
(conta de profissional com CRM verificado) pede acesso com o código, a mãe
aprova escolhendo o que ele vê (tudo, só gestação, só bebê) e por quanto
tempo, e pode cancelar quando quiser. Enquanto o acesso estiver ativo, o
médico pode enviar exames direto para o cofre. Cada pedido, abertura e envio
fica no registro de acessos da mãe. Tudo isso é garantido no banco (RLS),
não só nas telas.

Outros: cadastro com e-mail ou Apple, consentimento LGPD, sinais de alerta
com botão para o SAMU, apagar conta e todos os dados, Premium (cofre
ilimitado; o grátis guarda 30 documentos, ajuste em `FREE_DOCUMENT_LIMIT`).

**Conteúdo médico a validar:** `src/content/prenatal.ts` (exames, sinais de
alerta) e `src/content/baby.ts` (testes, vacinas, curvas da OMS
arredondadas). Precisa da revisão do responsável técnico antes de publicar.

## Como rodar

1. `npm install`
2. Copie `.env.example` para `.env` (já vem com a URL e a chave pública do projeto "MOM" no Supabase; a chave anon é pública por design, a segurança fica na RLS).
3. No Supabase: rode `supabase/migrations/20261218000000_initial_schema.sql`
   (SQL Editor ou `supabase db push`). Ele cria tabelas, RLS, funções e o
   bucket privado `documents`.
4. Auth do Supabase: ative Apple em Authentication → Providers (bundle id
   `com.gestation.app`).
5. `npx expo start` (ou `eas build --profile development`).

## Assinatura (RevenueCat)

- Entitlement `premium`, offering padrão com os planos.
- Chaves em `EXPO_PUBLIC_REVENUECAT_IOS_KEY` / `..._ANDROID_KEY`.
- Deploy do webhook: `supabase functions deploy revenuecat-webhook --no-verify-jwt`
  e `supabase secrets set REVENUECAT_WEBHOOK_AUTH=<valor>`; no RevenueCat
  configure a URL da função com o mesmo valor no header Authorization.

## Médicos

- Recomendados: `supabase/seed_recommended_doctors.example.sql`.
- Verificar CRM de quem se cadastrou como profissional:
  `update profiles set doctor_verified = true where id = '...'` depois de
  conferir no portal do CFM.

## Estrutura

```
app/                 telas (expo-router)
  (auth)/            login, cadastro, recuperar senha
  (app)/(tabs)/      abas da mãe
  (app)/             modais da mãe (gestação, bebê, medida, compartilhar, alertas)
  (doctor)/          área do médico
  add-document, settings, premium, access-log   telas compartilhadas
src/content/         conteúdo médico (a validar)
src/repositories/    acesso ao Supabase
src/services/        RevenueCat, lembretes, abrir documentos
supabase/            migração, webhook, exemplo de seed
```
