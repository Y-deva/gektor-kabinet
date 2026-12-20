<script setup lang="ts"></script>

<template>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="#order" aria-label="Гектор — перейти к заявке">
        <svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
          <rect width="40" height="40" rx="12" fill="#0F5B43" />
          <path d="M11.5 13.5h12v4.2h-7.1v3.2h5.8v4.1h-5.8v4.7h-4.9V13.5Z" fill="#FFFFFF" />
          <circle cx="29" cy="13.6" r="3.1" fill="#D9F36F" />
        </svg>
        <span class="brand-text">
          <span class="brand-name">Гектор</span>
          <span class="brand-tag">B2B-закупки</span>
        </span>
      </a>

      <nav class="header-nav" aria-label="Разделы заявки">
        <a class="nav-link is-active" href="#order" aria-current="location">Заявка</a>
        <a class="nav-link" href="#items">Позиции</a>
        <a class="nav-link" href="#payment">Оплата</a>
      </nav>

      <div class="header-account">
        <span class="demo-chip">
          <span class="demo-chip-dot" aria-hidden="true"></span>
          Учебный демо-доступ
        </span>
        <span class="avatar" aria-label="Покупатель: ООО «Учебный покупатель»">УП</span>
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background: rgb(247 245 240 / 86%);
  border-bottom: 1px solid rgb(24 33 29 / 7%);
  backdrop-filter: blur(18px) saturate(1.25);
}

.header-inner {
  display: flex;
  align-items: center;
  gap: 26px;
  min-height: 68px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 11px;
  color: inherit;
  text-decoration: none;
}

.brand-mark {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  box-shadow: 0 8px 16px rgb(15 91 67 / 18%);
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.05;
}

.brand-name {
  font-size: 20px;
  font-weight: 760;
  letter-spacing: -0.03em;
  color: var(--ink-strong);
}

.brand-tag {
  margin-top: 3px;
  font-size: 9.5px;
  font-weight: 650;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
}

.header-nav {
  display: flex;
  align-items: center;
  gap: 3px;
  margin-left: 10px;
  padding: 4px;
  background: rgb(255 255 255 / 62%);
  border: 1px solid rgb(24 33 29 / 6%);
  border-radius: 999px;
}

.nav-link {
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: var(--muted-strong);
  text-decoration: none;
  transition:
    color 0.16s ease,
    background-color 0.16s ease;
}

.nav-link:hover {
  color: var(--ink-strong);
  background: rgb(15 91 67 / 6%);
}

.nav-link.is-active {
  background: var(--surface);
  color: var(--ink-strong);
  box-shadow: var(--shadow-soft);
}

.header-account {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

.demo-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 11px;
  background: var(--amber-bg);
  border: 1px solid var(--amber-line);
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 650;
  color: var(--amber-ink);
  white-space: nowrap;
}

.demo-chip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--amber-dot);
}

.avatar {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: var(--brand);
  color: #fff;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  box-shadow: var(--shadow-soft);
  flex: 0 0 auto;
}

@media (max-width: 820px) {
  .header-inner {
    gap: 14px;
    min-height: 62px;
  }

  .header-nav {
    display: none;
  }
}

@media (max-width: 560px) {
  .brand-mark {
    width: 34px;
    height: 34px;
  }

  .brand-name {
    font-size: 18px;
  }

  .brand-tag {
    display: none;
  }

  .demo-chip {
    display: none;
  }
}
</style>
