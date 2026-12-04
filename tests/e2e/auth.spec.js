import { expect, test } from '@playwright/test';

const openAuthPage = async (page, lang = 'ru') => {
  await page.addInitScript(({ initialLang }) => {
    localStorage.removeItem('streamlit-auth-token');
    localStorage.setItem('app-lang', initialLang);
  }, { initialLang: lang });
  await page.goto('/auth');
  await expect(page.locator('.auth-page')).toBeVisible();
};

test('login shows localized invalid credentials error and clears it when switching to register', async ({ page }) => {
  await page.route('**/auth/token', async (route) => {
    await route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({ detail: 'Incorrect email or password' }),
    });
  });

  await openAuthPage(page, 'ru');

  await page.locator('input[name="email"]').fill('wrong@example.com');
  await page.locator('input[name="password"]').fill('wrongpass');
  await page.locator('button[type="submit"]').click();

  await expect(page.locator('.form-error')).toHaveText('Email или пароль некорректны.');

  await page.locator('.switch-button').click();
  await expect(page.locator('.form-error')).toHaveCount(0);
});

test('register shows specific localized errors for duplicate email and short password', async ({ page }) => {
  let attempt = 0;
  await page.route('**/auth/register', async (route) => {
    attempt += 1;
    const detail = attempt === 1
      ? 'User already exists'
      : 'Password must contain at least 6 characters';
    await route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({ detail }),
    });
  });

  await openAuthPage(page, 'ru');
  await page.locator('.switch-button').click();

  await page.locator('input[name="name"]').fill('Alice');
  await page.locator('input[name="email"]').fill('alice@example.com');
  await page.locator('input[name="password"]').fill('secret123');
  await page.locator('button[type="submit"]').click();

  await expect(page.locator('.form-error')).toHaveText(
    'Пользователь с таким email уже зарегистрирован.'
  );

  await page.locator('input[name="password"]').fill('123');
  await page.locator('button[type="submit"]').click();

  await expect(page.locator('.form-error')).toHaveText(
    'Пароль должен содержать не менее 6 символов.'
  );
});

test('auth shows localized network and server errors without leaking raw internals', async ({ page }) => {
  await page.route('**/auth/token', async (route) => {
    await route.abort('failed');
  });

  await openAuthPage(page, 'ru');
  await page.locator('input[name="email"]').fill('alice@example.com');
  await page.locator('input[name="password"]').fill('secret123');
  await page.locator('button[type="submit"]').click();

  await expect(page.locator('.form-error')).toHaveText(
    'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.'
  );

  await page.unroute('**/auth/token');
  await page.route('**/auth/token', async (route) => {
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ detail: 'Traceback: internal database failure' }),
    });
  });

  await page.locator('button[type="submit"]').click();
  await expect(page.locator('.form-error')).toHaveText(
    'Внутренняя ошибка сервера. Попробуйте позже.'
  );
});

test('auth uses English dictionary and falls back on unknown 400 detail', async ({ page }) => {
  let attempt = 0;
  await page.route('**/auth/token', async (route) => {
    attempt += 1;
    const detail = attempt === 1
      ? 'Incorrect email or password'
      : 'Some unexpected backend error';
    await route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({ detail }),
    });
  });

  await openAuthPage(page, 'en');
  await page.locator('input[name="email"]').fill('alice@example.com');
  await page.locator('input[name="password"]').fill('wrongpass');
  await page.locator('button[type="submit"]').click();

  await expect(page.locator('.form-error')).toHaveText('Incorrect email or password.');

  await page.locator('button[type="submit"]').click();
  await expect(page.locator('.form-error')).toHaveText('Authentication failed');
});
