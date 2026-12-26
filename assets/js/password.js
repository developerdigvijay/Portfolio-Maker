document.querySelectorAll('[aria-label="Toggle password visibility"]').forEach(button => {
  button.addEventListener('click', () => {
    const input = button.previousElementSibling;
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(visible));
    button.querySelector('i').className = visible ? 'fa fa-eye-slash' : 'fa fa-eye';
  });
});
