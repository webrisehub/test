document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const messageDiv = document.getElementById("message");

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const remember = document.getElementById("remember").checked;

    // Show loading message
    messageDiv.textContent = "Logging in...";
    messageDiv.className = "message loading";

    try {
      const response = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
          remember,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        messageDiv.textContent = "✓ Login successful! Redirecting...";
        messageDiv.className = "message success";

        // Store token if remember me is checked
        if (remember) {
          localStorage.setItem("authToken", data.token);
          localStorage.setItem("userEmail", email);
        } else {
          sessionStorage.setItem("authToken", data.token);
        }

        // Redirect after 1.5 seconds
        setTimeout(() => {
          window.location.href = "/dashboard";
        }, 1500);
      } else {
        messageDiv.textContent = `✗ ${data.message || "Login failed. Please try again."}`;
        messageDiv.className = "message error";
      }
    } catch (error) {
      messageDiv.textContent = "✗ An error occurred. Please try again.";
      messageDiv.className = "message error";
      console.error("Error:", error);
    }
  });

  // Clear message when user starts typing
  document.getElementById("email").addEventListener("input", () => {
    if (messageDiv.classList.contains("error")) {
      messageDiv.className = "message";
    }
  });

  document.getElementById("password").addEventListener("input", () => {
    if (messageDiv.classList.contains("error")) {
      messageDiv.className = "message";
    }
  });
});
