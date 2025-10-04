document.addEventListener("DOMContentLoaded", () => {
  // Lista de rotas
  const listaRotas = document.getElementById("lista-rotas");
  if (listaRotas) {
  fetch("rotas.json")
      .then(res => {
        if (!res.ok) throw new Error("Erro HTTP: " + res.status);
        return res.json();
      })
      .then(rotas => {
        if (!Array.isArray(rotas) || rotas.length === 0) {
          listaRotas.innerHTML = "<li>Nenhuma rota encontrada.</li>";
          return;
        }
        rotas.forEach(r => {
          const li = document.createElement("li");
          li.innerHTML = `<a href="rota.html?id=${r.id}">${r.nome}</a>`;
          listaRotas.appendChild(li);
        });
      })
      .catch(err => {
        console.error("Erro ao carregar rotas:", err);
        listaRotas.innerHTML = `<li style="color:red;">Falha ao carregar rotas.json (${err.message})</li>`;
      });
  }

  // Nova lista de rotas profissional
  const rotasLista = document.getElementById("rotas-lista");
  if (rotasLista) {
    Promise.all([
      fetch("rotas.json").then(res => res.json()),
      fetch("onibus.json").then(res => res.json())
    ]).then(([rotas, onibus]) => {
      rotasLista.innerHTML = "";
      rotas.forEach(rota => {
        const onibusRelacionado = onibus.find(o => String(o.id) === String(rota.id));
        const div = document.createElement("div");
        div.style = "background:#222; margin:16px 0; padding:18px 20px; border-radius:8px; box-shadow:0 2px 8px rgba(255,102,0,0.12); display:flex; align-items:center; justify-content:space-between;";
        div.innerHTML = `
          <div>
            <span style='color:#ff6600;font-size:18px;font-weight:bold;'>${rota.nome}</span><br>
            ${onibusRelacionado ? `<span style='color:#fff;'>Ônibus: <b style='color:#ff6600;'>${onibusRelacionado.numero}</b> — <span style='color:#ff6600;'>${onibusRelacionado.status}</span></span>` : `<span style='color:#fff;'>Ônibus não relacionado</span>`}
          </div>
          <button class='btn' style='min-width:120px;' data-rota-id='${rota.id}'>Ver Trajeto</button>
        `;
        rotasLista.appendChild(div);
        const btn = div.querySelector("button");
        btn.addEventListener("click", () => mostrarMinimapa(rota));
      });
    }).catch(err => {
      rotasLista.innerHTML = `<div style='color:red;'>Falha ao carregar rotas ou ônibus.</div>`;
    });
  }

  // Função para mostrar minimapa
  function mostrarMinimapa(rota) {
    const modal = document.getElementById("modal-minimapa");
    const titulo = document.getElementById("minimapa-titulo");
    const mapaDiv = document.getElementById("minimapa");
    if (!modal || !mapaDiv || !rota) return;
    modal.style.display = "flex";
    titulo.textContent = rota.nome;
    mapaDiv.innerHTML = "";
    // Remove mapa anterior se existir
    if (window._minimapa) {
      window._minimapa.remove();
      window._minimapa = null;
    }
    setTimeout(() => {
      window._minimapa = L.map("minimapa").setView([-23.5, -46.6], 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors"
      }).addTo(window._minimapa);
      fetch(rota.arquivo)
        .then(res => res.json())
        .then(geo => {
          const layer = L.geoJSON(geo).addTo(window._minimapa);
          window._minimapa.fitBounds(layer.getBounds());
        });
    }, 100);
    // Fechar modal
    const fechar = document.getElementById("fechar-modal");
    if (fechar) {
      fechar.onclick = () => {
        modal.style.display = "none";
        if (window._minimapa) {
          window._minimapa.remove();
          window._minimapa = null;
        }
      };
    }
    // Fechar ao clicar fora do modal
    modal.onclick = (e) => {
      if (e.target === modal) {
        modal.style.display = "none";
        if (window._minimapa) {
          window._minimapa.remove();
          window._minimapa = null;
        }
      }
    };
  }

  // Exibir rota no mapa
  if (window.location.href.includes("rota.html")) {
    const params = new URLSearchParams(window.location.search);
    const rotaId = params.get("id");

  fetch("rotas.json")
      .then(res => res.json())
      .then(rotas => {
        const rota = rotas.find(r => String(r.id) === String(rotaId));
        if (!rota) throw new Error("Rota não encontrada");

        document.getElementById("rota-nome").innerText = rota.nome;

        const map = L.map("map").setView([-23.5, -46.6], 12);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors"
        }).addTo(map);

  fetch(`${rota.arquivo}`)
          .then(res => res.json())
          .then(geo => {
            const layer = L.geoJSON(geo).addTo(map);
            map.fitBounds(layer.getBounds());
          });
      })
      .catch(err => {
        console.error(err);
        document.getElementById("rota-nome").innerText = "Erro ao carregar rota";
      });
  }
});
