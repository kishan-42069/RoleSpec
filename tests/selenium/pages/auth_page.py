"""Page Objects for Login and Registration workflows."""
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select

from .base_page import BasePage


class LoginPage(BasePage):
    """Encapsulates locators and actions for /login.html."""

    EMAIL_INPUT = (By.CSS_SELECTOR, "[data-testid='login-email']")
    PASSWORD_INPUT = (By.CSS_SELECTOR, "[data-testid='login-password']")
    SUBMIT_BTN = (By.CSS_SELECTOR, "[data-testid='login-submit-btn']")
    ALERT_BOX = (By.CSS_SELECTOR, "[data-testid='login-alert']")

    def load(self):
        self.open("/login.html")
        self.wait_visible(self.EMAIL_INPUT)

    def login(self, email, password):
        self.fill(self.EMAIL_INPUT, email)
        self.fill(self.PASSWORD_INPUT, password)
        self.click(self.SUBMIT_BTN)

    def get_alert_text(self):
        return self.get_text(self.ALERT_BOX)


class RegisterPage(BasePage):
    """Encapsulates locators and actions for /register.html."""

    NAME_INPUT = (By.CSS_SELECTOR, "[data-testid='register-name']")
    EMAIL_INPUT = (By.CSS_SELECTOR, "[data-testid='register-email']")
    PASSWORD_INPUT = (By.CSS_SELECTOR, "[data-testid='register-password']")
    ROLE_SELECT = (By.CSS_SELECTOR, "[data-testid='register-role']")
    SUBMIT_BTN = (By.CSS_SELECTOR, "[data-testid='register-submit-btn']")
    ALERT_BOX = (By.CSS_SELECTOR, "[data-testid='register-alert']")

    def load(self):
        self.open("/register.html")
        self.wait_visible(self.NAME_INPUT)

    def register(self, name, email, password, role="seeker"):
        self.fill(self.NAME_INPUT, name)
        self.fill(self.EMAIL_INPUT, email)
        self.fill(self.PASSWORD_INPUT, password)
        Select(self.wait_visible(self.ROLE_SELECT)).select_by_value(role)
        self.click(self.SUBMIT_BTN)

    def get_alert_text(self):
        return self.get_text(self.ALERT_BOX)
