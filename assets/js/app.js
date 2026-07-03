let listaEstadios = [];
let listaFavoritosUsuario = [];

async function buscarEstadios() {
  const resposta = await fetch(`${urlApi}/estadios`);
  listaEstadios = await resposta.json();
  return listaEstadios;
}

async function buscarFavoritosDoUsuario() {
  if (!usuarioLogado) {
    listaFavoritosUsuario = [];
    return listaFavoritosUsuario;
  }
  const resposta = await fetch(`${urlApi}/favoritos?usuario_id=${usuarioLogado.id}`);
  listaFavoritosUsuario = await resposta.json();
  return listaFavoritosUsuario;
}

function estadioEhFavorito(idEstadio) {
  return listaFavoritosUsuario.some(fav => fav.estadio_id === idEstadio);
}

async function alternarFavorito(idEstadio, botao) {
  if (!usuarioLogado) {
    window.location.href = "login.html";
    return;
  }

  const favoritoExistente = listaFavoritosUsuario.find(fav => fav.estadio_id === idEstadio);

  if (favoritoExistente) {
    await fetch(`${urlApi}/favoritos/${favoritoExistente.id}`, { method: "DELETE" });
    listaFavoritosUsuario = listaFavoritosUsuario.filter(fav => fav.id !== favoritoExistente.id);
    botao.querySelector("i").className = "bi bi-heart";
    botao.classList.remove("favorito-marcado");
  } else {
    const novoFavorito = { usuario_id: usuarioLogado.id, estadio_id: idEstadio };
    const resposta = await fetch(`${urlApi}/favoritos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(novoFavorito)
    });
    const favoritoCriado = await resposta.json();
    listaFavoritosUsuario.push(favoritoCriado);
    botao.querySelector("i").className = "bi bi-heart-fill";
    botao.classList.add("favorito-marcado");
  }
}

async function montarCarrossel() {
  const destaques = listaEstadios.filter(e => e.destaque === true);
  const innerCarrossel = document.getElementById("carrossel-inner");
  const indicadores = document.getElementById("carrossel-indicadores");

  destaques.forEach(function (estadio, index) {
    const ativo = index === 0 ? "active" : "";

    const item = document.createElement("div");
    item.className = "carousel-item " + ativo;
    item.innerHTML = `
      <img src="${estadio.imagem_principal}" class="d-block w-100 img-carrossel" alt="${estadio.nome}">
      <div class="carousel-caption d-none d-md-block caption-carrossel">
        <h5>${estadio.nome}</h5>
        <p>${estadio.descricao}</p>
        <a href="detalhe.html?id=${estadio.id}" class="btn btn-verde">Ver detalhes</a>
      </div>
    `;
    innerCarrossel.appendChild(item);

    const indicador = document.createElement("button");
    indicador.type = "button";
    indicador.setAttribute("data-bs-target", "#carrossel-estadios");
    indicador.setAttribute("data-bs-slide-to", index);
    if (index === 0) indicador.classList.add("active");
    indicadores.appendChild(indicador);
  });
}

function montarCards(estadiosParaExibir) {
  const container = document.getElementById("lista-estadios");
  container.innerHTML = "";

  if (estadiosParaExibir.length === 0) {
    container.innerHTML = '<div class="col-12"><p class="text-center">Nenhum estádio encontrado para essa pesquisa.</p></div>';
    return;
  }

  estadiosParaExibir.forEach(function (estadio) {
    const marcado = estadioEhFavorito(estadio.id);
    const iconeCoracao = marcado ? "bi-heart-fill" : "bi-heart";
    const classeMarcado = marcado ? "favorito-marcado" : "";

    const col = document.createElement("div");
    col.className = "col-12 col-sm-6 col-md-4 col-lg-3 mb-4";
    col.innerHTML = `
      <div class="card card-estadio h-100">
        <button class="botao-favorito ${classeMarcado}" data-id="${estadio.id}">
          <i class="bi ${iconeCoracao}"></i>
        </button>
        <a href="detalhe.html?id=${estadio.id}">
          <img src="${estadio.imagem_principal}" class="card-img-top img-card" alt="${estadio.nome}">
        </a>
        <div class="card-body">
          <h5 class="card-title">${estadio.nome}</h5>
          <p class="card-text texto-cidade"><i class="bi bi-geo-alt-fill"></i> ${estadio.cidade} - ${estadio.estado}</p>
          <p class="card-text">${estadio.descricao.substring(0, 100)}...</p>
        </div>
        <div class="card-footer">
          <a href="detalhe.html?id=${estadio.id}" class="btn btn-verde w-100">Ver mais</a>
        </div>
      </div>
    `;
    container.appendChild(col);
  });

  document.querySelectorAll(".botao-favorito").forEach(function (botao) {
    botao.addEventListener("click", function () {
      const idEstadio = parseInt(botao.getAttribute("data-id"));
      alternarFavorito(idEstadio, botao);
    });
  });
}

function filtrarEstadios(termoPesquisa) {
  const termo = termoPesquisa.trim().toLowerCase();

  if (termo === "") {
    montarCards(listaEstadios);
    return;
  }

  const filtrados = listaEstadios.filter(function (estadio) {
    return estadio.nome.toLowerCase().includes(termo) || estadio.descricao.toLowerCase().includes(termo);
  });

  montarCards(filtrados);
}

async function montarFavoritos() {
  carregarUsuarioDaSessao();
  const aviso = document.getElementById("aviso-favoritos");

  if (!usuarioLogado) {
    window.location.href = "login.html";
    return;
  }

  await buscarEstadios();
  await buscarFavoritosDoUsuario();

  const estadiosFavoritados = listaEstadios.filter(e => estadioEhFavorito(e.id));

  if (estadiosFavoritados.length === 0) {
    aviso.innerHTML = '<p>Você ainda não marcou nenhum estádio como favorito. Vá até a <a href="index.html#todos-estadios">lista de estádios</a> e clique no coração para adicionar.</p>';
  }

  montarCards(estadiosFavoritados);
}

function montarGrafico() {
  const estadiosOrdenados = [...listaEstadios].sort((a, b) => b.capacidade - a.capacidade);
  const ctx = document.getElementById("grafico-capacidade");

  new Chart(ctx, {
    type: "bar",
    data: {
      labels: estadiosOrdenados.map(e => e.nome),
      datasets: [{
        label: "Capacidade (torcedores)",
        data: estadiosOrdenados.map(e => e.capacidade),
        backgroundColor: "#4caf50"
      }]
    },
    options: {
      responsive: true,
      onClick: function (evento, elementos) {
        if (elementos.length === 0) return;
        const estadioClicado = estadiosOrdenados[elementos[0].index];
        window.location.href = `detalhe.html?id=${estadioClicado.id}`;
      },
      scales: {
        y: { beginAtZero: true }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}

async function iniciarHome() {
  carregarUsuarioDaSessao();
  await buscarEstadios();
  await buscarFavoritosDoUsuario();
  montarCarrossel();
  montarCards(listaEstadios);
  montarGrafico();
  montarMenuUsuario();

  const campoPesquisa = document.getElementById("campo-pesquisa");
  campoPesquisa.addEventListener("input", function () {
    filtrarEstadios(campoPesquisa.value);
  });
}

function configurarBotaoFavoritoDetalhe(idEstadio) {
  const botao = document.getElementById("botao-favorito-detalhe");
  const textoBotao = document.getElementById("texto-favorito-detalhe");

  if (!usuarioLogado) {
    botao.addEventListener("click", function () {
      window.location.href = "login.html";
    });
    return;
  }

  atualizarVisualBotaoDetalhe(botao, textoBotao, estadioEhFavorito(idEstadio));

  botao.addEventListener("click", async function () {
    await alternarFavorito(idEstadio, botao);
    atualizarVisualBotaoDetalhe(botao, textoBotao, estadioEhFavorito(idEstadio));
  });
}

function atualizarVisualBotaoDetalhe(botao, textoBotao, marcado) {
  const icone = botao.querySelector("i");
  if (marcado) {
    icone.className = "bi bi-heart-fill";
    textoBotao.textContent = "Remover dos favoritos";
    botao.classList.add("favorito-marcado");
  } else {
    icone.className = "bi bi-heart";
    textoBotao.textContent = "Adicionar aos favoritos";
    botao.classList.remove("favorito-marcado");
  }
}

async function montarDetalhe() {
  carregarUsuarioDaSessao();
  montarMenuUsuario();

  const params = new URLSearchParams(window.location.search);
  const id = parseInt(params.get("id"));

  await buscarEstadios();
  await buscarFavoritosDoUsuario();
  const estadio = listaEstadios.find(e => e.id === id);

  if (!estadio) {
    document.getElementById("info-geral").innerHTML = `
      <div class="alert alert-danger mt-4">Estádio não encontrado.</div>
    `;
    return;
  }

  configurarBotaoFavoritoDetalhe(estadio.id);

  document.title = estadio.nome + " | Estádios do Brasil";

  const secaoInfo = document.getElementById("info-geral");
  secaoInfo.innerHTML = `
    <div class="row">
      <div class="col-12 col-md-5 mb-3">
        <img src="${estadio.imagem_principal}" alt="${estadio.nome}" class="img-fluid rounded img-detalhe">
      </div>
      <div class="col-12 col-md-7">
        <h2 class="nome-estadio">${estadio.nome}</h2>
        <p class="descricao-longa">${estadio.conteudo}</p>
        <ul class="lista-info">
          <li><span class="label-info">📍 Cidade:</span> ${estadio.cidade} - ${estadio.estado}</li>
          <li><span class="label-info">👥 Capacidade:</span> ${estadio.capacidade.toLocaleString("pt-BR")} torcedores</li>
          <li><span class="label-info">📅 Ano de construção:</span> ${estadio.ano_construcao}</li>
          <li><span class="label-info">⚽ Time mandante:</span> ${estadio.time_mandante}</li>
          <li><span class="label-info">⭐ Em destaque:</span> ${estadio.destaque ? "Sim" : "Não"}</li>
        </ul>
      </div>
    </div>
  `;

  const secaoEventos = document.getElementById("lista-eventos");
  estadio.eventos.forEach(function (evento) {
    const col = document.createElement("div");
    col.className = "col-12 col-sm-6 col-md-4 mb-4";
    col.innerHTML = `
      <div class="card card-evento h-100">
        <img src="${evento.imagem}" alt="${evento.nome}" class="card-img-top img-evento">
        <div class="card-body">
          <h6 class="card-title">${evento.nome}</h6>
          <p class="card-text">${evento.descricao}</p>
        </div>
      </div>
    `;
    secaoEventos.appendChild(col);
  });
}

async function iniciarAdmin() {
  await buscarEstadios();
  montarTabelaAdmin();

  document.getElementById("botao-novo-estadio").addEventListener("click", function () {
    abrirFormularioAdmin(null);
  });

  document.getElementById("botao-cancelar-estadio").addEventListener("click", fecharFormularioAdmin);
  document.getElementById("botao-salvar-estadio").addEventListener("click", salvarEstadioAdmin);
}

function montarTabelaAdmin() {
  const corpo = document.getElementById("corpo-tabela-admin");
  corpo.innerHTML = "";

  listaEstadios.forEach(function (estadio) {
    const linha = document.createElement("tr");
    linha.innerHTML = `
      <td>${estadio.nome}</td>
      <td>${estadio.cidade}/${estadio.estado}</td>
      <td>${estadio.capacidade.toLocaleString("pt-BR")}</td>
      <td>${estadio.destaque ? "Sim" : "Não"}</td>
      <td>
        <button class="btn btn-sm btn-outline-secondary botao-editar-admin" data-id="${estadio.id}">Editar</button>
        <button class="btn btn-sm btn-outline-danger botao-excluir-admin" data-id="${estadio.id}">Excluir</button>
      </td>
    `;
    corpo.appendChild(linha);
  });

  document.querySelectorAll(".botao-editar-admin").forEach(function (botao) {
    botao.addEventListener("click", function () {
      const id = parseInt(botao.getAttribute("data-id"));
      const estadio = listaEstadios.find(e => e.id === id);
      abrirFormularioAdmin(estadio);
    });
  });

  document.querySelectorAll(".botao-excluir-admin").forEach(function (botao) {
    botao.addEventListener("click", function () {
      const id = parseInt(botao.getAttribute("data-id"));
      excluirEstadioAdmin(id);
    });
  });
}

function abrirFormularioAdmin(estadio) {
  document.getElementById("formulario-admin").classList.remove("d-none");
  document.getElementById("erro-formulario-admin").classList.add("d-none");
  document.getElementById("titulo-formulario-admin").textContent = estadio ? "Editar Estádio" : "Novo Estádio";

  document.getElementById("campo-id-estadio").value = estadio ? estadio.id : "";
  document.getElementById("campo-nome-estadio").value = estadio ? estadio.nome : "";
  document.getElementById("campo-cidade-estadio").value = estadio ? estadio.cidade : "";
  document.getElementById("campo-uf-estadio").value = estadio ? estadio.estado : "";
  document.getElementById("campo-capacidade-estadio").value = estadio ? estadio.capacidade : "";
  document.getElementById("campo-ano-estadio").value = estadio ? estadio.ano_construcao : "";
  document.getElementById("campo-time-estadio").value = estadio ? estadio.time_mandante : "";
  document.getElementById("campo-imagem-estadio").value = estadio ? estadio.imagem_principal : "";
  document.getElementById("campo-descricao-estadio").value = estadio ? estadio.descricao : "";
  document.getElementById("campo-conteudo-estadio").value = estadio ? estadio.conteudo : "";
  document.getElementById("campo-destaque-estadio").checked = estadio ? estadio.destaque : false;

  document.getElementById("formulario-admin").scrollIntoView({ behavior: "smooth" });
}

function fecharFormularioAdmin() {
  document.getElementById("formulario-admin").classList.add("d-none");
}

async function salvarEstadioAdmin() {
  const caixaErro = document.getElementById("erro-formulario-admin");
  caixaErro.classList.add("d-none");

  const idExistente = document.getElementById("campo-id-estadio").value;
  const nome = document.getElementById("campo-nome-estadio").value.trim();
  const cidade = document.getElementById("campo-cidade-estadio").value.trim();
  const estado = document.getElementById("campo-uf-estadio").value.trim();
  const capacidade = parseInt(document.getElementById("campo-capacidade-estadio").value);
  const anoConstrucao = parseInt(document.getElementById("campo-ano-estadio").value);
  const timeMandante = document.getElementById("campo-time-estadio").value.trim();
  const imagemPrincipal = document.getElementById("campo-imagem-estadio").value.trim();
  const descricao = document.getElementById("campo-descricao-estadio").value.trim();
  const conteudo = document.getElementById("campo-conteudo-estadio").value.trim();
  const destaque = document.getElementById("campo-destaque-estadio").checked;

  if (!nome || !cidade || !estado || !capacidade || !descricao) {
    caixaErro.textContent = "Preencha pelo menos nome, cidade, UF, capacidade e descrição.";
    caixaErro.classList.remove("d-none");
    return;
  }

  const dadosEstadio = {
    nome: nome,
    cidade: cidade,
    estado: estado,
    capacidade: capacidade,
    ano_construcao: anoConstrucao,
    time_mandante: timeMandante,
    imagem_principal: imagemPrincipal,
    descricao: descricao,
    conteudo: conteudo,
    destaque: destaque
  };

  try {
    if (idExistente) {
      const estadioAtual = listaEstadios.find(e => e.id === parseInt(idExistente));
      dadosEstadio.eventos = estadioAtual ? estadioAtual.eventos : [];
      await fetch(`${urlApi}/estadios/${idExistente}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dadosEstadio)
      });
    } else {
      dadosEstadio.eventos = [];
      await fetch(`${urlApi}/estadios`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dadosEstadio)
      });
    }

    fecharFormularioAdmin();
    await buscarEstadios();
    montarTabelaAdmin();
  } catch (erro) {
    caixaErro.textContent = "Não foi possível salvar. Verifique se o JSONServer está rodando.";
    caixaErro.classList.remove("d-none");
  }
}

async function excluirEstadioAdmin(id) {
  const confirmou = confirm("Tem certeza que deseja excluir este estádio?");
  if (!confirmou) return;

  await fetch(`${urlApi}/estadios/${id}`, { method: "DELETE" });
  await buscarEstadios();
  montarTabelaAdmin();
}
