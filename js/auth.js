/* ==========================================================================
   Dev Up — Autenticação (entrar.html, cadastro.html, recuperar-senha.html)
   ========================================================================== */

(function () {
  document.addEventListener("DOMContentLoaded", async function () {
    const { renderLogo, Store, Utils, supabase } = window.DevUp;

    document.querySelectorAll("[data-logo]").forEach(function (el) {
      el.innerHTML = renderLogo({
        variant: el.getAttribute("data-variant") || "light",
        size: el.getAttribute("data-size") || "lg",
        showSlogan: el.getAttribute("data-slogan") === "true",
      });
    });

    const modelo = Utils.getQueryParam("modelo");
    const retorno = Utils.getQueryParam("retorno");
    const plano = Utils.getQueryParam("plano");

    async function redirectAfterAuth() {
      if (plano === "pro") {
        try {
          const url = await Store.startCheckout(Utils.detectUserCurrency());
          window.location.href = url;
          return;
        } catch (err) {
          Utils.showToast(err.message || "Abrindo sua conta...", "info");
          window.location.href = "dashboard.html?aba=account";
          return;
        }
      }
      if (modelo) {
        window.location.href = "criar.html?modelo=" + encodeURIComponent(modelo);
        return;
      }
      if (retorno && /^[a-zA-Z0-9._/?=&%-]+$/.test(retorno)) {
        window.location.href = retorno;
        return;
      }
      window.location.href = "dashboard.html";
    }

    // Preserva ?plano=pro nos links entre entrar.html e cadastro.html
    if (plano === "pro") {
      document.querySelectorAll('a[href="entrar.html"], a[href="cadastro.html"]').forEach(function (a) {
        a.setAttribute("href", a.getAttribute("href") + "?plano=pro");
      });
    }

    // Login
    const loginForm = document.getElementById("login-form");
    if (loginForm) {
      if (await Store.getCurrentUser()) {
        await redirectAfterAuth();
        return;
      }
      const feedback = document.getElementById("auth-feedback");
      loginForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        feedback.innerHTML = "";
        const fd = new FormData(loginForm);
        try {
          await Store.loginUser({
            email: fd.get("email"),
            password: fd.get("password"),
          });
          await redirectAfterAuth();
        } catch (err) {
          feedback.innerHTML =
            '<div class="alert alert-error">' + Utils.escapeHtml(err.message) + "</div>";
        }
      });
    }

    // Cadastro
    const registerForm = document.getElementById("register-form");
    if (registerForm) {
      if (await Store.getCurrentUser()) {
        await redirectAfterAuth();
        return;
      }
      const feedback = document.getElementById("auth-feedback");
      registerForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        feedback.innerHTML = "";
        const fd = new FormData(registerForm);
        const password = String(fd.get("password") || "");
        const confirm = String(fd.get("confirmPassword") || "");
        if (password !== confirm) {
          feedback.innerHTML =
            '<div class="alert alert-error">As senhas informadas não coincidem.</div>';
          return;
        }
        try {
          const res = await Store.registerUser({
            name: fd.get("name"),
            email: fd.get("email"),
            companyName: fd.get("companyName"),
            password,
          });
          if (res && res.needsEmailConfirmation) {
            feedback.innerHTML =
              '<div class="alert alert-info">Conta criada! Enviamos um link de confirmação para o seu e-mail. Confirme e faça login para concluir sua assinatura Pro.</div>';
            registerForm.reset();
            return;
          }
          await redirectAfterAuth();
        } catch (err) {
          feedback.innerHTML =
            '<div class="alert alert-error">' + Utils.escapeHtml(err.message) + "</div>";
        }
      });
    }

    // Recuperar e redefinir senha (Supabase Auth)
    const forgotForm = document.getElementById("forgot-form");
    const resetForm = document.getElementById("reset-form");
    if (forgotForm && resetForm) {
      const feedback = document.getElementById("auth-feedback");

      if (supabase && supabase.auth) {
        supabase.auth.onAuthStateChange(function (event) {
          if (event === "PASSWORD_RECOVERY") {
            resetForm.classList.remove("hidden");
            forgotForm.classList.add("hidden");
            feedback.innerHTML =
              '<div class="alert alert-info">Link validado! Defina sua nova senha abaixo.</div>';
          }
        });
      }

      if (window.location.hash && window.location.hash.includes("type=recovery")) {
        resetForm.classList.remove("hidden");
        forgotForm.classList.add("hidden");
      }

      forgotForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        feedback.innerHTML = "";
        const fd = new FormData(forgotForm);
        const activeEmail = String(fd.get("email") || "").trim().toLowerCase();
        try {
          const res = await Store.requestPasswordReset(activeEmail);
          feedback.innerHTML =
            '<div class="alert alert-info">' + Utils.escapeHtml(res.message) + "</div>";
          forgotForm.reset();
        } catch (err) {
          feedback.innerHTML =
            '<div class="alert alert-error">' + Utils.escapeHtml(err.message) + "</div>";
        }
      });

      resetForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        feedback.innerHTML = "";
        const fd = new FormData(resetForm);
        try {
          await Store.updatePasswordFromRecovery(fd.get("newPassword"));
          feedback.innerHTML =
            '<div class="alert alert-success">Senha redefinida com sucesso! Você já pode <a href="entrar.html" style="text-decoration:underline;font-weight:700">entrar com sua nova senha</a>.</div>';
          resetForm.classList.add("hidden");
          forgotForm.reset();
        } catch (err) {
          feedback.innerHTML =
            '<div class="alert alert-error">' + Utils.escapeHtml(err.message) + "</div>";
        }
      });
    }
  });
})();

