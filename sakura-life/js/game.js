/* Sakura Life — application bootstrap */
(() => {
  "use strict";

  const game = {
    title: "Sakura Life",
    version: "0.1.0",
    phase: "boot",
    world: {
      day: 1,
      time: 8 * 60,
      weather: "sunny",
      season: "spring",
      location: "home"
    },
    player: {
      name: "Alex",
      age: 13,
      energy: 100,
      mood: 80,
      coins: 25,
      inventory: [],
      skills: { creativity: 1, sports: 1, knowledge: 1, kindness: 1 }
    },
    flags: { firstLaunch: true }
  };

  const app = document.querySelector("#app");
  if (!app) return;

  function renderWelcome() {
    app.innerHTML = `
      <section class="loading-screen">
        <div class="logo-mark">桜</div>
        <p class="eyebrow">TU HISTORIA EMPIEZA AQUÍ</p>
        <h1>Sakura Life</h1>
        <p class="subtitle">Un pequeño mundo lleno de posibilidades.</p>
        <button class="start-button" type="button">Comenzar aventura <span>→</span></button>
        <p class="loading-note">Día 1 · Primavera · 08:00</p>
      </section>`;

    app.querySelector(".start-button")?.addEventListener("click", () => {
      game.phase = "character-intro";
      renderIntro();
    });
  }

  function renderIntro() {
    app.innerHTML = `
      <section class="loading-screen intro-screen">
        <p class="eyebrow">DÍA 1 · LUNES · PRIMAVERA</p>
        <h1>Un nuevo comienzo.</h1>
        <p class="subtitle">Hoy empieza tu nueva vida en Sakura Town.<br>Conocerás gente, descubrirás lugares y escribirás tu propia historia.</p>
        <div class="intro-card">
          <span class="intro-icon">🏡</span>
          <div><strong>Tu nuevo hogar</strong><small>Un lugar tranquilo en el corazón del barrio.</small></div>
        </div>
        <button class="start-button" type="button">Entrar en Sakura Town <span>→</span></button>
      </section>`;

    app.querySelector(".start-button")?.addEventListener("click", () => {
      game.phase = "town";
      renderTown();
    });
  }

  function renderTown() {
    app.innerHTML = `
      <section class="town-screen">
        <header class="topbar">
          <div class="brand"><span>桜</span><strong>SAKURA LIFE</strong></div>
          <div class="date-pill">🌸 LUNES · DÍA 1 <b>08:00</b></div>
          <div class="wallet">🪙 <b>${game.player.coins}</b></div>
        </header>
        <div class="town-layout">
          <aside class="profile-panel">
            <p class="eyebrow">TU PERSONAJE</p>
            <div class="avatar">🙂</div>
            <h2>${game.player.name}</h2>
            <p class="muted">Estudiante · 13 años</p>
            <div class="stat"><span>Energía</span><b>${game.player.energy}%</b><i><em style="width:${game.player.energy}%"></em></i></div>
            <div class="stat"><span>Ánimo</span><b>${game.player.mood}%</b><i><em style="width:${game.player.mood}%"></em></i></div>
            <div class="profile-tip">✨ <span>Explora el barrio y descubre nuevas actividades.</span></div>
          </aside>
          <main class="world-panel">
            <div class="world-heading"><div><p class="eyebrow">TU BARRIO</p><h1>Sakura Town</h1><p class="muted">Un día perfecto para salir a explorar.</p></div><div class="weather">☀️ <span>18°<small>Despejado</small></span></div></div>
            <div class="map-grid">
              <button class="place place-school" data-place="Instituto Sakura"><span>🏫</span><b>Instituto Sakura</b><small>Clases y amigos</small></button>
              <button class="place place-park" data-place="Parque de los Cerezos"><span>🌸</span><b>Parque de los Cerezos</b><small>Relájate y pasea</small></button>
              <button class="place place-shop" data-place="Tienda Neko"><span>🏪</span><b>Tienda Neko</b><small>Objetos y snacks</small></button>
              <button class="place place-home" data-place="Tu casa"><span>🏡</span><b>Tu casa</b><small>Descansa y personaliza</small></button>
              <button class="place place-cafe" data-place="Cafetería Komorebi"><span>🍡</span><b>Cafetería Komorebi</b><small>Un lugar para quedar</small></button>
              <button class="place place-court" data-place="Cancha deportiva"><span>🏀</span><b>Cancha deportiva</b><small>Practica y mejora</small></button>
            </div>
            <div class="notice" id="location-notice">📍 Estás en casa. ¿Adónde te gustaría ir?</div>
          </main>
        </div>
      </section>`;

    app.querySelectorAll("[data-place]").forEach((button) => {
      button.addEventListener("click", () => {
        const place = button.dataset.place;
        game.world.location = place;
        const notice = app.querySelector("#location-notice");
        if (notice) notice.textContent = `📍 Has llegado a ${place}. Pronto habrá nuevas actividades por descubrir.`;
      });
    });
  }

  renderWelcome();
})();