import { Locator, Page } from '@playwright/test';

/** Page Object for /login.html using role-based and label locators. */
export class LoginPage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitBtn: Locator;
  readonly alertBox: Locator;

  constructor(private readonly page: Page) {
    this.emailInput = page.getByLabel('Email Address', { exact: true });
    this.passwordInput = page.getByLabel('Password', { exact: true });
    this.submitBtn = page.getByRole('button', { name: 'Sign In' });
    this.alertBox = page.getByTestId('login-alert');
  }

  async goto() {
    await this.page.goto('/login.html');
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitBtn.click();
  }
}

/** Page Object for /register.html using role-based and label locators. */
export class RegisterPage {
  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly roleSelect: Locator;
  readonly submitBtn: Locator;
  readonly alertBox: Locator;

  constructor(private readonly page: Page) {
    this.nameInput = page.getByLabel('Full Name', { exact: true });
    this.emailInput = page.getByLabel('Email Address', { exact: true });
    this.passwordInput = page.getByLabel('Password', { exact: true });
    this.roleSelect = page.getByLabel('Account Role', { exact: true });
    this.submitBtn = page.getByRole('button', { name: 'Create Account' });
    this.alertBox = page.getByTestId('register-alert');
  }

  async goto() {
    await this.page.goto('/register.html');
  }

  async register(name: string, email: string, password: string, role: 'seeker' | 'recruiter' = 'seeker') {
    await this.nameInput.fill(name);
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.roleSelect.selectOption(role);
    await this.submitBtn.click();
  }
}
