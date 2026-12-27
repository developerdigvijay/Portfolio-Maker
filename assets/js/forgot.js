const form = document.getElementById("forgotForm");
const message = document.getElementById("forgotMsg");
const submit = form.querySelector('[type="submit"]');

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = document.getElementById("email").value.trim();
  submit.disabled = true;
  message.dataset.state = "pending";
  message.textContent = "Requesting a reset link…";
  try {
    const response = await fetch("/api/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      message.dataset.state = "error";
      message.textContent = data.error || "Please try again.";
      return;
    }
    message.dataset.state = "success";
    form.reset();
    message.textContent =
      "If an account matches that email, you’ll receive a link valid for 15 minutes.";
  } catch {
    message.dataset.state = "error";
    message.textContent = "Could not reach the server. Please try again.";
  } finally {
    submit.disabled = false;
  }
});
