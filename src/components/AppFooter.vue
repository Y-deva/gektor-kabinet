<template>
  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand">
        <span class="footer-mark" aria-hidden="true">Г</span>
        <div>
          <p class="footer-title">Гектор</p>
          <p class="footer-sub">Учебный демо-стенд закупок</p>
        </div>
      </div>
      <p class="footer-note">
        Все данные, реквизиты и документы вымышленные. Оплата не проводится.
      </p>
      <p class="footer-meta">Заявка № 853933 · DEMO</p>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  border-top: 1px solid rgb(24 33 29 / 8%);
  background: rgb(255 255 255 / 40%);
}

.footer-inner {
  display: flex;
  align-items: center;
  gap: 20px;
  padding-top: 20px;
  padding-bottom: 22px;
}

.footer-brand {
  display: flex;
  align-items: center;
  gap: 9px;
}

.footer-mark {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 9px;
  background: var(--brand);
  color: #fff;
  font-size: 13px;
  font-weight: 750;
}

.footer-title {
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--ink-strong);
}

.footer-sub {
  margin-top: 2px;
  font-size: 10.5px;
  color: var(--muted);
}

.footer-note {
  margin-left: auto;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--muted);
}

.footer-meta {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted-strong);
  white-space: nowrap;
}

@media (max-width: 820px) {
  .footer-inner {
    flex-wrap: wrap;
    gap: 10px 16px;
  }

  .footer-note {
    order: 3;
    margin-left: 0;
    flex-basis: 100%;
  }

  .footer-meta {
    margin-left: auto;
  }
}
</style>
