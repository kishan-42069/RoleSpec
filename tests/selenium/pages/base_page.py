"""Base Page Object encapsulating explicit WebDriverWait helpers."""
from selenium.common.exceptions import NoSuchElementException, StaleElementReferenceException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait


class BasePage:
    """Shared explicit-wait primitives inherited by all Selenium Page Objects."""

    def __init__(self, driver, base_url, timeout=10):
        self.driver = driver
        self.base_url = base_url
        self.wait = WebDriverWait(
            driver,
            timeout,
            ignored_exceptions=(NoSuchElementException, StaleElementReferenceException),
        )

    def wait_page_ready(self):
        # Wait for full document + deferred ES module execution before interacting.
        self.wait.until(lambda d: d.execute_script("return document.readyState") == "complete")

    def open(self, path):
        self.driver.get(f"{self.base_url}{path}")
        self.wait_page_ready()

    def scroll_into_center(self, element):
        self.driver.execute_script(
            "arguments[0].scrollIntoView({block: 'center', inline: 'nearest'});", element
        )

    def wait_visible(self, locator):
        return self.wait.until(EC.visibility_of_element_located(locator))

    def wait_invisible(self, locator):
        return self.wait.until(EC.invisibility_of_element_located(locator))

    def wait_clickable(self, locator):
        return self.wait.until(EC.element_to_be_clickable(locator))

    def wait_url_contains(self, fragment):
        self.wait.until(EC.url_contains(fragment))
        self.wait_page_ready()

    def click(self, locator):
        element = self.wait_clickable(locator)
        self.scroll_into_center(element)
        element.click()

    def fill(self, locator, text):
        element = self.wait_visible(locator)
        self.scroll_into_center(element)
        element.click()
        element.clear()
        if text:
            for _ in range(3):
                element.send_keys(text)
                if element.get_attribute("value") == text:
                    break
                element.clear()
        self.wait.until(lambda _d: element.get_attribute("value") == text)

    def get_text(self, locator):
        return self.wait_visible(locator).text

    def logout(self):
        self.click((By.CSS_SELECTOR, "[data-testid='logout-btn']"))
        self.wait_url_contains("/login.html")

    def get_toast_text(self):
        return self.get_text((By.CSS_SELECTOR, "[data-testid='toast-notification']"))

    def wait_for_toast_containing(self, expected_substring):
        locator = (By.CSS_SELECTOR, "[data-testid='toast-notification']")
        self.wait.until(
            lambda d: any(
                expected_substring.lower() in el.text.lower()
                for el in d.find_elements(*locator)
                if el.is_displayed()
            )
        )
        return self.get_toast_text()
