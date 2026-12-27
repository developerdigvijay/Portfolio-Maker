const token = new URLSearchParams(location.hash.slice(1)).get("token");
history.replaceState(null, "", location.pathname);
const heading = document.getElementById("heading");
const subtitle = document.querySelector(".subtitle");
const retry = document.getElementById("retry");
const form = document.getElementById("resetForm");
const message = document.getElementById("resetMsg");
const submit = form.querySelector('[type="submit"]');
if (!token || !/^[a-f0-9]{64}$/.test(token)) {
  form.hidden = true;
  retry.hidden = false;
  heading.textContent = "Request a new link";
  subtitle.hidden = true;
  message.dataset.state = "error";
  message.textContent = "This link is incomplete or outdated.";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = document.getElementById("password").value;
  submit.disabled = true;
  message.dataset.state = "pending";
  message.textContent = "Updating password…";
  try {
    const response = await fetch("/api/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      message.dataset.state = "error";
      message.textContent = data.error || "Please try again.";
      retry.hidden = false;
      return;
    }
    message.dataset.state = "success";
    form.reset();
    form.hidden = true;
    retry.hidden = true;
    heading.textContent = "Password updated";
    subtitle.hidden = true;
    message.textContent =
      "You can now log in with your new password.";
  } catch {
    message.dataset.state = "error";
    message.textContent = "Could not reach the server. Please try again.";
  } finally {
    submit.disabled = false;
  }
});
