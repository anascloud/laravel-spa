export const site = {
  name: "Laravel SPA",
  tagline: "The SPA experience for Laravel.",
  description:
    "Laravel SPA is a zero-configuration SPA navigation engine for Laravel. App-like navigation with no React, no Vue, no build step and no JavaScript to write.",
  repo: "https://github.com/anascloud/laravel-spa",
  packagist: "https://packagist.org/packages/anascloud/laravel-spa",
  command: "composer require anascloud/laravel-spa",
  version: "1.0.0",
} as const;

export const navigation = [
  { label: "Docs", href: "/docs" },
  { label: "How it works", href: "/docs/how-it-works" },
  { label: "Configuration", href: "/docs/configuration" },
  { label: "Changelog", href: "/changelog" },
] as const;

export const stats = [
  { value: "3.8 kB", label: "runtime, gzipped" },
  { value: "0", label: "npm dependencies" },
  { value: "1", label: "middleware added" },
  { value: "100%", label: "your existing Blade" },
] as const;

export const features = [
  {
    title: "Zero configuration",
    body: "Package discovery registers the provider, appends one middleware to the web group and injects the runtime. No layout edits, no build step.",
    tag: "install",
  },
  {
    title: "Your Blade stays yours",
    body: "Routes, controllers, policies, validation and components keep working exactly as they do today. The fragment is your rendered HTML.",
    tag: "php",
  },
  {
    title: "Prefetch on intent",
    body: "Hover, focus or touch a link and the fragment is already in memory. Marked with a header so side effects can be skipped.",
    tag: "speed",
  },
  {
    title: "Native view transitions",
    body: "The browser's View Transitions API, styled with plain CSS. No animation library and no polyfill shipped.",
    tag: "motion",
  },
  {
    title: "Honest fallbacks",
    body: "Redirects, downloads, errors, cross-origin links and excluded routes all fall back to a real page load. No broken states.",
    tag: "safety",
  },
  {
    title: "Small surface area",
    body: "One middleware, one event, two Artisan commands and a config file you never have to publish. Nothing else to learn.",
    tag: "api",
  },
] as const;

export const comparison = [
  { capability: "Full document per click", classic: true, spa: false },
  { capability: "CSS / JS re-parsed on visit", classic: true, spa: false },
  { capability: "Framework or build tooling required", classic: false, spa: false },
  { capability: "Language you write", classic: "PHP", spa: "PHP" },
  { capability: "App-like instant navigation", classic: false, spa: true },
  { capability: "Prefetch on hover / focus", classic: false, spa: true },
  { capability: "Native view transitions", classic: false, spa: true },
  { capability: "Falls back to a full load", classic: "always", spa: "on exception" },
] as const;

export const fallbacks = [
  "File downloads & streamed responses",
  "Redirects and expired sessions",
  "Excluded paths such as Horizon or Livewire",
  "Cross-origin links and target=_blank",
  "Parse failures and network errors",
  "Forms, CSRF and validation",
] as const;
