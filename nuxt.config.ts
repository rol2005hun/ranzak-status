export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',

  app: {
    head: {
      titleTemplate: '%s | ranzak.dev status'
    }
  },

  devtools: { enabled: true },
  srcDir: 'app/',
  serverDir: 'server/',

  build: {
    transpile: ['pinia-orm']
  },

  modules: [
    '@nuxt/eslint',
    '@nuxt/fonts',
    '@nuxt/hints',
    '@nuxt/icon',
    '@nuxt/image',
    '@nuxt/scripts',
    '@nuxt/test-utils',
    '@nuxt/a11y',
    '@nuxtjs/i18n',
    '@pinia/nuxt',
    '@pinia/colada-nuxt',
    '@vueuse/nuxt',
    '@nuxtjs/color-mode',
    '@nuxtjs/seo',
    'pinia-plugin-persistedstate/nuxt'
  ],

  site: {
    url: 'https://status.ranzak.dev',
    name: 'ranzak.dev status',
    description: 'Live status and incident history for all ranzak.dev services.'
  },

  seo: {
    automaticTwitterTags: false
  },

  runtimeConfig: {
    adminToken: '',
    mongodbUri: '',
    cronSecret: '',
    discordWebhookUrl: '',
    imgurClientId: ''
  },

  nitro: {
    storage: {
      status: { driver: 'fs', base: './.data/status' }
    }
  },

  fonts: {
    families: [
      { name: 'Geist', provider: 'google', weights: [400, 500, 600, 700] },
      { name: 'Geist Mono', provider: 'google', weights: [400, 500] }
    ]
  },

  routeRules: {
    '/**': { robots: false },
    '/*.webp': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
    '/*.svg': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
    '/*.ico': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } }
  },

  colorMode: {
    preference: 'system',
    fallback: 'light',
    classSuffix: ''
  },

  sitemap: {
    zeroRuntime: true
  },

  ogImage: {
    enabled: false
  },

  icon: {
    clientBundle: {
      scan: true,
      icons: [
        'ph:check-bold',
        'ph:warning-bold',
        'ph:lightning-slash-bold',
        'ph:circle-notch-bold',
        'ph:compass-tool',
        'ph:plugs-connected',
        'ph:cube',
        'ph:arrow-up-right',
        'ph:warning-circle',
        'ph:pulse-bold',
        'ph:moon-fill',
        'ph:sun-fill',
        'ph:waves-fill',
        'ph:flower-lotus-fill',
        'ph:tree-evergreen-fill',
        'ph:sun-horizon-fill',
        'ph:moon-stars-fill',
        'ph:snowflake-fill',
        'ph:palette',
        'ph:caret-down',
        'ph:translate',
        'ph:seal-check',
        'ph:lightning-slash',
        'ph:warning',
        'ph:shield-check-bold',
        'ph:lock-key-open',
        'ph:lock-key',
        'ph:megaphone',
        'ph:trash',
        'ph:paper-plane-tilt',
        'ph:pencil-simple',
        'ph:x',
        'ph:stack',
        'ph:heartbeat',
        'ph:app-window',
        'ph:number-circle-two',
        'ph:number-circle-one',
        'ph:chart-line-up',
        'ph:wallet',
        'ph:magnifying-glass',
        'ph:wrench',
        'ph:calendar-blank',
        'ph:arrow-left',
        'ph:lock',
        'ph:copy',
        'ph:check',
        'ph:arrows-clockwise',
        'ph:bell-ringing',
        'ph:download-simple',
        'ph:rss',
        'ph:bell',
        'ph:code',
        'ph:command',
        'ph:plus',
        'ph:upload-simple'
      ]
    }
  },

  hints: {
    devtools: true,
    features: {
      lazyLoad: { logs: false, devtools: true }
    }
  },

  css: ['@/assets/scss/main.scss'],

  components: [
    { path: '~/components/shared', prefix: 'App' },
    { path: '~/features', pattern: '**/components/**/*.vue', pathPrefix: false }
  ],

  imports: {
    dirs: ['composables', 'stores', 'features/*/composables', 'features/*/stores']
  },

  i18n: {
    defaultLocale: 'en',
    locales: [
      { code: 'en', name: 'English', language: 'en-US' },
      { code: 'de', name: 'Deutsch', language: 'de-DE' },
      { code: 'it', name: 'Italiano', language: 'it-IT' },
      { code: 'hu', name: 'Magyar', language: 'hu-HU' },
      { code: 'zh', name: '中文', language: 'zh-CN' },
      { code: 'ja', name: '日本語', language: 'ja-JP' },
      { code: 'ru', name: 'Русский', language: 'ru-RU' },
      { code: 'es', name: 'Español', language: 'es-ES' },
      { code: 'fr', name: 'Français', language: 'fr-FR' },
      { code: 'pt', name: 'Português', language: 'pt-BR' },
      { code: 'ko', name: '한국어', language: 'ko-KR' },
      { code: 'tr', name: 'Türkçe', language: 'tr-TR' },
      { code: 'pl', name: 'Polski', language: 'pl-PL' },
      { code: 'nl', name: 'Nederlands', language: 'nl-NL' }
    ],
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_locale',
      fallbackLocale: 'en'
    },
    strategy: 'no_prefix'
  },

  typescript: {
    strict: true,
    typeCheck: true,
    tsConfig: {
      compilerOptions: {
        noUnusedLocals: true,
        noUnusedParameters: true,
        noImplicitReturns: true,
        noFallthroughCasesInSwitch: true,
        noUncheckedIndexedAccess: true,
        noImplicitOverride: true,
        allowUnreachableCode: false
      }
    }
  },

  vite: {
    optimizeDeps: {
      include: ['pinia-orm', 'pinia-orm/decorators']
    }
  },

  hooks: {
    'vite:extendConfig'(config) {
      if (config.css && 'devSourcemap' in config.css) {
        const cssSourcemap = config.css.devSourcemap;
        delete config.css.devSourcemap;
        const currentSourcemap =
          typeof config.dev?.sourcemap === 'object' ? config.dev.sourcemap : {};
        Object.assign(config, {
          dev: {
            ...config.dev,
            sourcemap: {
              ...currentSourcemap,
              css: cssSourcemap
            }
          }
        });
      }
    }
  }
});
