const passwordToggle = document.querySelector('[data-password-toggle]');
const passwordInput = document.getElementById(passwordToggle.getAttribute('aria-controls'));
passwordToggle.hidden = false;
passwordToggle.addEventListener('click', () => {
    const visible = passwordInput.type === 'password';
    passwordInput.type = visible ? 'text' : 'password';
    passwordToggle.setAttribute('aria-pressed', String(visible));
    passwordToggle.textContent = visible ? 'پنهان کردن' : 'نمایش';
});
