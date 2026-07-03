let usuarioLogado = null;

function carregarUsuarioDaSessao() {
  const dadosSalvos = sessionStorage.getItem("usuarioLogado");
  usuarioLogado = dadosSalvos ? JSON.parse(dadosSalvos) : null;
  return usuarioLogado;
}

function salvarUsuarioNaSessao(usuario) {
  usuarioLogado = usuario;
  sessionStorage.setItem("usuarioLogado", JSON.stringify(usuario));
}

function encerrarSessao() {
  usuarioLogado = null;
  sessionStorage.removeItem("usuarioLogado");
  window.location.href = "index.html";
}

async function realizarLogin(login, senha) {
  const caixaErro = document.getElementById("erro-login");
  caixaErro.classList.add("d-none");

  if (!login || !senha) {
    caixaErro.textContent = "Preencha login e senha.";
    caixaErro.classList.remove("d-none");
    return;
  }

  try {
    const resposta = await fetch(`${urlApi}/usuarios?login=${encodeURIComponent(login)}&senha=${encodeURIComponent(senha)}`);
    const encontrados = await resposta.json();

    if (encontrados.length === 0) {
      caixaErro.textContent = "Login ou senha incorretos.";
      caixaErro.classList.remove("d-none");
      return;
    }

    salvarUsuarioNaSessao(encontrados[0]);
    window.location.href = "index.html";
  } catch (erro) {
    caixaErro.textContent = "Não foi possível conectar ao servidor. Verifique se o JSONServer está rodando.";
    caixaErro.classList.remove("d-none");
  }
}

async function realizarCadastro(nome, login, email, senha, confirmarSenha) {
  const caixaErro = document.getElementById("erro-cadastro");
  const caixaSucesso = document.getElementById("sucesso-cadastro");
  caixaErro.classList.add("d-none");
  caixaSucesso.classList.add("d-none");

  if (!nome || !login || !email || !senha || !confirmarSenha) {
    caixaErro.textContent = "Preencha todos os campos.";
    caixaErro.classList.remove("d-none");
    return;
  }

  if (senha !== confirmarSenha) {
    caixaErro.textContent = "As senhas não coincidem.";
    caixaErro.classList.remove("d-none");
    return;
  }

  try {
    const respostaExistente = await fetch(`${urlApi}/usuarios?login=${encodeURIComponent(login)}`);
    const jaExiste = await respostaExistente.json();

    if (jaExiste.length > 0) {
      caixaErro.textContent = "Esse login já está em uso. Escolha outro.";
      caixaErro.classList.remove("d-none");
      return;
    }

    const novoUsuario = { login: login, senha: senha, nome: nome, email: email, admin: false };

    const respostaCadastro = await fetch(`${urlApi}/usuarios`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(novoUsuario)
    });

    if (!respostaCadastro.ok) {
      caixaErro.textContent = "Não foi possível concluir o cadastro. Tente novamente.";
      caixaErro.classList.remove("d-none");
      return;
    }

    caixaSucesso.textContent = "Cadastro realizado com sucesso! Redirecionando para o login...";
    caixaSucesso.classList.remove("d-none");
    setTimeout(function () {
      window.location.href = "login.html";
    }, 1800);
  } catch (erro) {
    caixaErro.textContent = "Não foi possível conectar ao servidor. Verifique se o JSONServer está rodando.";
    caixaErro.classList.remove("d-none");
  }
}

function montarMenuUsuario() {
  carregarUsuarioDaSessao();

  const itemLogin = document.getElementById("item-login");
  const itemLogout = document.getElementById("item-logout");
  const itemFavoritos = document.getElementById("item-favoritos");
  const itemCadastroItens = document.getElementById("item-cadastro-itens");
  const nomeUsuarioMenu = document.getElementById("nome-usuario-menu");

  if (usuarioLogado) {
    itemLogin.classList.add("d-none");
    itemLogout.classList.remove("d-none");
    itemFavoritos.classList.remove("d-none");
    nomeUsuarioMenu.textContent = usuarioLogado.nome.split(" ")[0];

    if (usuarioLogado.admin) {
      itemCadastroItens.classList.remove("d-none");
    } else {
      itemCadastroItens.classList.add("d-none");
    }
  } else {
    itemLogin.classList.remove("d-none");
    itemLogout.classList.add("d-none");
    itemFavoritos.classList.add("d-none");
    itemCadastroItens.classList.add("d-none");
  }
}
