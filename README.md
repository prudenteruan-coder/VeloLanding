# VeloLanding — Páginas que impulsionam seus planos

Plataforma web de criação de landing pages para pequenos negócios, MEIs, prestadores de serviços e empreendedores iniciantes, publicada em [velolanding.com](https://velolanding.com).

O front-end é feito em **HTML, CSS e JavaScript puros**, sem frameworks e sem etapa de build. A autenticação, o banco de dados e o armazenamento usam o **Supabase**; as assinaturas do plano Pro usam o **Stripe**; e o site é hospedado na **Vercel**, que também executa as funções serverless da pasta `api/`.

> Nota histórica: o projeto nasceu com o nome **Dev Up**, e o repositório ainda se chama `devup`. Nomes internos legados (como o namespace `window.DevUp` e as variáveis CSS `--devup-*`) foram mantidos de propósito: eles não aparecem para o visitante, e renomeá-los seria uma mudança grande e arriscada sem benefício para o usuário final.

## Funcionalidades

- **Página inicial institucional (`index.html`)**: cabeçalho responsivo com menu mobile, Hero com simulador interativo de edição ao vivo, diferenciais, seção "Como funciona", modelos demonstrativos com pré-visualização real, planos (grátis e Pro), formulário de contato e rodapé com Privacidade e Termos.
- **Autenticação (`entrar.html`, `cadastro.html`, `recuperar-senha.html`)**: criação de conta, login e recuperação de senha via Supabase Auth, com sessão persistente e proteção de rotas privadas.
- **Dashboard do usuário (`dashboard.html`)**: visão geral com métricas, busca e filtro por status (*Publicada* / *Rascunho*), ações para editar, visualizar, publicar/retirar do ar, duplicar, excluir, copiar link compartilhável e baixar HTML pronto, além da caixa de entrada de **Contatos recebidos** e **Configurações da conta**.
- **Criador guiado em 5 etapas (`criar.html`)**: informações do negócio, escolha entre 6 modelos visuais (com recomendação por segmento), personalização com sugestões automáticas de textos, upload de imagem, cores e fonte, pré-visualização em desktop/tablet/celular e publicação com validação de slug.
- **Editor visual dividido (`editor.html`)**: painel de edição em abas, reordenação e ocultação de seções, pré-visualização ao vivo, indicador de alterações não salvas e exportação da landing page em arquivo `.html` autônomo.
- **Página pública (`pagina.html` e rotas `/<slug>`)**: a página publicada do cliente, com botão de WhatsApp e formulário de captação de contatos com proteção anti-spam e LGPD. As rotas amigáveis são resolvidas pela função `api/page.mjs` (ver `vercel.json`).
- **Plano Pro (Stripe)**: checkout de assinatura em BRL ou USD com detecção automática de moeda, portal do cliente para gerenciar/cancelar e webhook que sincroniza o status da assinatura no Supabase.

## Estrutura do projeto

```text
devup/
├── index.html             # Página inicial institucional
├── entrar.html            # Login
├── cadastro.html          # Cadastro
├── recuperar-senha.html    # Recuperação e redefinição de senha
├── dashboard.html         # Painel do usuário (páginas, contatos e conta)
├── criar.html             # Criador guiado em 5 etapas
├── editor.html            # Editor visual dividido
├── pagina.html            # Visualizador público de landing pages
├── privacidade.html       # Política de Privacidade (LGPD)
├── termos.html            # Termos de Uso
├── vercel.json            # Rewrites das rotas públicas /<slug>
├── api/                   # Funções serverless (Vercel)
│   ├── page.mjs           # Serve a página pública pelo slug
│   ├── checkout.mjs       # Cria a sessão de checkout do Stripe
│   ├── portal.mjs         # Portal do cliente Stripe
│   └── webhook.mjs        # Webhook do Stripe -> Supabase
├── supabase/              # Schema, grants, storage, billing e e-mails de auth
├── assets/                # Logo, favicon e ilustrações dos modelos
├── css/
│   ├── base.css           # Identidade visual, paleta e componentes base
│   ├── home.css           # Estilos da página inicial
│   ├── app.css            # Estilos de auth, dashboard, wizard e editor
│   └── renderer.css       # Estilos das variantes de landing page
└── js/
    ├── icons.js           # Ícones SVG inline e logotipo
    ├── utils.js           # Validações, XSS, slug, WhatsApp, imagens
    ├── templates.js       # Modelos profissionais e segmentos
    ├── suggestions.js     # Sugestões automáticas de conteúdo
    ├── supabase-config.js # Cliente Supabase (chave publishable, pública)
    ├── store.js           # Camada de dados sobre o Supabase
    ├── renderer.js        # Renderizador e exportador de HTML autônomo
    ├── home.js            # Lógica da página inicial
    ├── auth.js            # Lógica de autenticação
    ├── dashboard.js       # Lógica do painel do usuário
    ├── wizard.js          # Lógica do criador em 5 etapas
    ├── editor.js          # Lógica do editor visual
    └── public-page.js     # Lógica da página pública
```

## Variáveis de ambiente (Vercel)

As funções da pasta `api/` leem segredos **somente** de variáveis de ambiente configuradas na Vercel — nenhum segredo fica no código:

| Variável | Uso |
| --- | --- |
| `STRIPE_SECRET_KEY` | Chave secreta da API do Stripe |
| `STRIPE_WEBHOOK_SECRET` | Assinatura de verificação do webhook do Stripe |
| `STRIPE_PRICE_ID_BRL` | Preço da assinatura Pro em reais |
| `STRIPE_PRICE_ID_USD` | Preço da assinatura Pro em dólares |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave de serviço do Supabase (apenas no servidor) |

A chave do Supabase presente em `js/supabase-config.js` é a **publishable key**, pública por design e protegida pelas políticas de Row Level Security (RLS).

## Como executar e publicar

- **Localmente**: sirva a pasta com qualquer servidor estático (por exemplo, a extensão *Live Server* no VS Code). As páginas estáticas funcionam assim; as rotas `/<slug>` e as funções de `api/` só rodam no ambiente da Vercel (ou com `vercel dev`).
- **Publicação**: o deploy é feito pela Vercel a partir deste repositório. Mudanças na branch `main` vão para produção, então alterações devem passar por branch + pull request antes do merge.
