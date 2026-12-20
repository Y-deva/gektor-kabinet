<script setup lang="ts"></script>

<template>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="#order" aria-label="Гектор — перейти к заявке">
        <svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
          <rect width="40" height="40" rx="3" fill="#2F4F8D" />
          <path d="M11.5 13.5h12v4.2h-7.1v3.2h5.8v4.1h-5.8v4.7h-4.9V13.5Z" fill="#FFFFFF" />
        </svg>
        <span class="brand-text">
          <span class="brand-name">Гек<span>тор</span></span>
          <span class="brand-tag">B2B-закупки</span>
        </span>
      </a>

      <nav class="header-nav" aria-label="Разделы заявки">
        <a class="nav-link is-active" href="#order" aria-current="location">Заявка</a>
        <a class="nav-link" href="#items">Позиции</a>
        <a class="nav-link" href="#payment">Оплата</a>
        <a class="nav-link" href="#web3">Web3</a>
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
  background: var(--surface);
  border-bottom: 1px solid var(--line);
}

.header-inner {
  display: flex;
  align-items: center;
  gap: 32px;
  min-height: 76px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  color: inherit;
  text-decoration: none;
  flex-shrink: 0;
}

.brand:hover {
  text-decoration: none;
}

.brand-mark {
  width: 36px;
  height: 36px;
  border-radius: 3px;
  flex: 0 0 auto;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.05;
}

.brand-name {
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--ink);
}

.brand-name span {
  color: var(--brand);
}

.brand-tag {
  margin-top: 4px;
  padding-left: 10px;
  border-left: 1px solid var(--line);
  font-size: 10.5px;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}

.header-nav {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 8px;
}

.nav-link {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  font-size: 15px;
  font-weight: 500;
  color: var(--ink);
  text-decoration: none;
  transition:
    background-color 0.12s ease,
    color 0.12s ease;
}

.nav-link:hover {
  background: var(--surface-soft);
  color: var(--ink);
  text-decoration: none;
}

.nav-link.is-active {
  background: transparent;
  color: var(--brand);
  box-shadow: none;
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
  gap: 6px;
  padding: 5px 9px;
  background: var(--surface-soft);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 500;
  color: var(--muted);
  white-space: nowrap;
}

.demo-chip-dot {
  width: 5px;
  height: 5px;
  border-radius: 1px;
  background: var(--brand);
  flex: 0 0 auto;
}

.avatar {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--brand);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
  flex: 0 0 auto;
}

@media (max-width: 820px) {
  .header-inner {
    gap: 16px;
    min-height: 68px;
  }

  .header-nav {
    display: none;
  }
}

@media (max-width: 560px) {
  .brand-mark {
    width: 32px;
    height: 32px;
  }

  .brand-name {
    font-size: 20px;
  }

  .brand-tag {
    display: none;
  }

  .demo-chip {
    display: none;
  }
}
</style>
