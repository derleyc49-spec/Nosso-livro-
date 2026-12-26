
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";

import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

/*
  CONFIGURAÇÃO FIREBASE
  Mantém o projeto original.
*/

const firebaseConfig = {
  apiKey: "AIzaSyB3GPTqPod_k9wcoP83RnFbJUPnae-qc3c",
  authDomain: "nosso-livro-783fe.firebaseapp.com",
  projectId: "nosso-livro-783fe",
  storageBucket: "nosso-livro-783fe.appspot.com",
  messagingSenderId: "569703141969",
  appId: "1:569703141969:web:19fde9bfe69b95a6f01e70"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

/*
  ACESSO

  Mantém a senha que já existia no projeto.
  Atenção: uma senha validada apenas no navegador
  não substitui autenticação segura no Firebase.
*/

const senhaCorreta = "Alone007";

const TOTAL_PAGINAS = 300;
const TEMAS = [
  "royal",
  "midnight",
  "ocean",
  "ice",
  "silver",
  "sapphire",
  "lavender",
  "emerald",
  "rose",
  "classic"
];

const MUSICAS = [
  "musica1.mp3",
  "musica2.mp3",
  "musica3.mp3",
  "musica7.mp3",
  "musica11.mp3",
  "musica14.mp3"
];

/* ELEMENTOS */

const elemento = (id) => document.getElementById(id);

const senhaTela = elemento("senhaTela");
const capa = elemento("capa");
const livro = elemento("livro");

const senhaInput = elemento("senhaInput");
const loginForm = elemento("loginForm");
const loginError = elemento("loginError");

const texto = elemento("texto");
const box = elemento("paperFrame");

const corFundo = elemento("corFundo");
const corTexto = elemento("corTexto");
const fonte = elemento("fonte");

const paginaNum = elemento("paginaNum");
const buscarPagina = elemento("buscarPagina");

const musica = elemento("musica");
const seletorMusica = elemento("seletorMusica");
const playMusica = elemento("playMusica");
const volumeMusica = elemento("volumeMusica");

const configDialog = elemento("configDialog");
const temaSelect = elemento("temaSelect");
const molduraSelect = elemento("molduraSelect");

const saveStatus = elemento("saveStatus");

/* ESTADO */

let pagina = 1;

let unsubscribePagina = null;

let corFundoAtual = "#f8fbff";
let corTextoAtual = "#17243a";
let fonteAtual = "DM Sans";

let salvamentoPendente = null;
let carregamentoEmCurso = false;
let salvamentoEmCurso = false;

let ultimaMusica = "musica1.mp3";
let indiceMusica = 0;

/* NOTIFICAÇÕES */

let toastTimer;

function avisar(mensagem) {
  const toast = elemento("toast");

  if (!toast) return;

  toast.textContent = mensagem;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

/* ESTADO DE SALVAMENTO */

function mostrarEstado(mensagem) {
  if (saveStatus) {
    saveStatus.textContent = mensagem;
  }
}

/* LOGIN */

loginForm.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const senha = senhaInput.value.trim();

  if (senha !== senhaCorreta) {
    loginError.textContent = "Senha incorreta. Tente novamente.";
    senhaInput.value = "";
    senhaInput.focus();
    return;
  }

  loginError.textContent = "";

  senhaTela.hidden = true;
  capa.hidden = false;

  tentarTocarMusica();
});

/* ABRIR DIÁRIO */

elemento("abrirDiario").addEventListener("click", () => {
  capa.hidden = true;
  livro.hidden = false;

  carregarPagina();
});

/* LIMPEZA DA ESCUTA */

function pararEscuta() {
  if (unsubscribePagina) {
    unsubscribePagina();
    unsubscribePagina = null;
  }
}

/* SALVAR PÁGINA */

async function salvarPagina() {
  if (carregamentoEmCurso || salvamentoEmCurso) return;

  clearTimeout(salvamentoPendente);

  mostrarEstado("Salvando...");

  salvamentoPendente = setTimeout(async () => {
    salvamentoEmCurso = true;

    try {
      await setDoc(
        doc(db, "livro", "pagina_" + pagina),
        {
          texto: texto.value,
          corFundo: corFundoAtual,
          corTexto: corTextoAtual,
          fonte: fonteAtual
        },
        { merge: true }
      );

      mostrarEstado("Salvo com sucesso ✓");

    } catch (erro) {
      console.error("Erro ao salvar página:", erro);
      mostrarEstado("Erro ao salvar. Verifique a conexão.");
    } finally {
      salvamentoEmCurso = false;
    }

  }, 450);
}

/* CARREGAR PÁGINA */

function carregarPagina() {
  clearTimeout(salvamentoPendente);
  pararEscuta();

  mostrarEstado("Carregando...");

  paginaNum.innerHTML =
    `▤ <strong>${pagina}</strong> / ${TOTAL_PAGINAS}`;

  carregamentoEmCurso = true;

  unsubscribePagina = onSnapshot(
    doc(db, "livro", "pagina_" + pagina),

    (documento) => {
      if (documento.exists()) {
        const dados = documento.data();

        texto.value = dados.texto || "";

        corFundoAtual = dados.corFundo || "#f8fbff";
        corTextoAtual = dados.corTexto || "#17243a";
        fonteAtual = dados.fonte || "DM Sans";

      } else {
        texto.value = "";

        corFundoAtual = "#f8fbff";
        corTextoAtual = "#17243a";
        fonteAtual = "DM Sans";
      }

      aplicarCores();
      carregarFonte();

      carregamentoEmCurso = false;

      mostrarEstado("Pronto para escrever");
    },

    (erro) => {
      console.error("Erro ao carregar página:", erro);

      carregamentoEmCurso = false;

      mostrarEstado("Não foi possível carregar a página.");

      avisar("Erro de conexão com o Firebase.");
    }
  );
}

/* CORES */

function aplicarCores() {
  texto.style.backgroundColor = corFundoAtual;
  texto.style.color = corTextoAtual;

  corFundo.value = corFundoAtual;
  corTexto.value = corTextoAtual;
}

/* FONTE */

function carregarFonte() {
  texto.style.fontFamily = fonteAtual;
  fonte.value = fonteAtual;
}

/* ALTERAR FUNDO */

corFundo.addEventListener("input", (evento) => {
  corFundoAtual = evento.target.value;

  aplicarCores();
  salvarPagina();
});

/* ALTERAR TEXTO */

corTexto.addEventListener("input", (evento) => {
  corTextoAtual = evento.target.value;

  aplicarCores();
  salvarPagina();
});

/* ALTERAR FONTE */

fonte.addEventListener("change", (evento) => {
  fonteAtual = evento.target.value;

  carregarFonte();
  salvarPagina();
});

/* ESCREVER */

texto.addEventListener("input", () => {
  salvarPagina();
});

/* NAVEGAÇÃO */

async function mudarPagina(novaPagina) {
  if (novaPagina < 1 || novaPagina > TOTAL_PAGINAS) return;

  clearTimeout(salvamentoPendente);

  pagina = novaPagina;

  carregarPagina();
}

elemento("paginaAnterior").addEventListener("click", () => {
  if (pagina > 1) mudarPagina(pagina - 1);
});

elemento("paginaProxima").addEventListener("click", () => {
  if (pagina < TOTAL_PAGINAS) mudarPagina(pagina + 1);
});

/* VOLTAR PARA CAPA */

elemento("voltarCapa").addEventListener("click", () => {
  clearTimeout(salvamentoPendente);
  pararEscuta();

  livro.hidden = true;
  capa.hidden = false;
});

/* PESQUISA */

elemento("pesquisaForm").addEventListener("submit", (evento) => {
  evento.preventDefault();

  const numero = Number.parseInt(buscarPagina.value, 10);

  if (!Number.isInteger(numero) || numero < 1 || numero > TOTAL_PAGINAS) {
    avisar("Digite uma página entre 1 e 300.");
    return;
  }

  mudarPagina(numero);
});

/* TEMAS */

function aplicarTema(tema) {
  if (!TEMAS.includes(tema)) tema = "royal";

  document.body.dataset.theme = tema;

  temaSelect.value = tema;
}

function aplicarMoldura(moldura) {
  const molduras = ["glow", "silver", "simple", "double"];

  if (!molduras.includes(moldura)) moldura = "glow";

  box.classList.remove(
    "frame-silver",
    "frame-simple",
    "frame-double"
  );

  if (moldura === "silver") {
    box.classList.add("frame-silver");
  }

  if (moldura === "simple") {
    box.classList.add("frame-simple");
  }

  if (moldura === "double") {
    box.classList.add("frame-double");
  }

  molduraSelect.value = moldura;
}

/* PREFERÊNCIAS */

function carregarPreferencias() {
  let tema = "royal";
  let moldura = "glow";

  try {
    tema = localStorage.getItem("meuDiarioTema") || "royal";
    moldura = localStorage.getItem("meuDiarioMoldura") || "glow";
  } catch (erro) {
    console.warn("Não foi possível ler preferências:", erro);
  }

  aplicarTema(tema);
  aplicarMoldura(moldura);
}

elemento("abrirConfiguracoes").addEventListener("click", () => {
  if (typeof configDialog.showModal === "function") {
    configDialog.showModal();
  }
});

elemento("salvarConfiguracoes").addEventListener("click", () => {
  const tema = temaSelect.value;
  const moldura = molduraSelect.value;

  aplicarTema(tema);
  aplicarMoldura(moldura);

  try {
    localStorage.setItem("meuDiarioTema", tema);
    localStorage.setItem("meuDiarioMoldura", moldura);
  } catch (erro) {
    console.error("Erro ao guardar preferências:", erro);
    avisar("Não foi possível guardar as preferências.");
    return;
  }

  configDialog.close();

  avisar("Preferências guardadas!");
});

/* MÚSICA */

function atualizarBotaoMusica() {
  playMusica.textContent = musica.paused ? "▶" : "Ⅱ";

  playMusica.setAttribute(
    "aria-label",
    musica.paused ? "Reproduzir música" : "Pausar música"
  );
}

function atualizarIndiceMusica() {
  indiceMusica = MUSICAS.indexOf(seletorMusica.value);

  if (indiceMusica < 0) indiceMusica = 0;
}

async function tentarTocarMusica() {
  try {
    musica.volume = Number(volumeMusica.value);
    await musica.play();

    atualizarBotaoMusica();

  } catch (erro) {
    console.log("Reprodução automática não permitida:", erro);
    atualizarBotaoMusica();
  }
}

async function trocarMusica() {
  const arquivo = seletorMusica.value;

  if (!MUSICAS.includes(arquivo)) return;

  musica.pause();
  musica.src = arquivo;
  musica.load();

  ultimaMusica = arquivo;

  atualizarIndiceMusica();

  await tentarTocarMusica();
}

elemento("trocarMusica").addEventListener("click", trocarMusica);

playMusica.addEventListener("click", async () => {
  if (musica.paused) {
    await tentarTocarMusica();
  } else {
    musica.pause();
    atualizarBotaoMusica();
  }
});

volumeMusica.addEventListener("input", () => {
  musica.volume = Number(volumeMusica.value);
});

elemento("musicaAnterior").addEventListener("click", async () => {
  atualizarIndiceMusica();

  indiceMusica =
    (indiceMusica - 1 + MUSICAS.length) % MUSICAS.length;

  seletorMusica.value = MUSICAS[indiceMusica];

  await trocarMusica();
});

elemento("musicaProxima").addEventListener("click", async () => {
  atualizarIndiceMusica();

  indiceMusica =
    (indiceMusica + 1) % MUSICAS.length;

  seletorMusica.value = MUSICAS[indiceMusica];

  await trocarMusica();
});

seletorMusica.addEventListener("change", trocarMusica);

musica.addEventListener("play", atualizarBotaoMusica);
musica.addEventListener("pause", atualizarBotaoMusica);
musica.addEventListener("ended", atualizarBotaoMusica);

/* APAGAR DIÁRIO */

async function apagarDiario() {
  const confirmar = window.confirm(
    "ATENÇÃO!\n\nTem certeza de que deseja apagar TODO o diário?\n\nAs 300 páginas serão excluídas permanentemente do Firebase.\n\nFaça uma cópia de segurança antes de continuar."
  );

  if (!confirmar) return;

  const botao = elemento("apagarDiario");

  botao.disabled = true;
  botao.textContent = "Apagando...";

  clearTimeout(salvamentoPendente);
  pararEscuta();

  try {
    for (let inicio = 1; inicio <= TOTAL_PAGINAS; inicio += 30) {
      const fim = Math.min(inicio + 29, TOTAL_PAGINAS);

      const tarefas = [];

      for (let numero = inicio; numero <= fim; numero++) {
        tarefas.push(
          deleteDoc(doc(db, "livro", "pagina_" + numero))
        );
      }

      await Promise.all(tarefas);
    }

    pagina = 1;

    texto.value = "";

    corFundoAtual = "#f8fbff";
    corTextoAtual = "#17243a";
    fonteAtual = "DM Sans";

    aplicarCores();
    carregarFonte();

    paginaNum.innerHTML =
      `▤ <strong>1</strong> / ${TOTAL_PAGINAS}`;

    avisar("Diário apagado.");

    carregarPagina();

  } catch (erro) {
    console.error("Erro ao apagar diário:", erro);

    avisar("Erro ao apagar. Verifique as permissões do Firebase.");

    carregarPagina();

  } finally {
    botao.disabled = false;
    botao.innerHTML = "▤ <span>Apagar todo o diário</span>";
  }
}

elemento("apagarDiario").addEventListener("click", apagarDiario);

/* SWIPE NO TELEMÓVEL */

let inicioX = 0;
let inicioY = 0;

box.addEventListener("touchstart", (evento) => {
  inicioX = evento.changedTouches[0].clientX;
  inicioY = evento.changedTouches[0].clientY;
}, { passive: true });

box.addEventListener("touchend", (evento) => {
  const fimX = evento.changedTouches[0].clientX;
  const fimY = evento.changedTouches[0].clientY;

  const diferencaX = fimX - inicioX;
  const diferencaY = fimY - inicioY;

  if (Math.abs(diferencaX) > 80 && Math.abs(diferencaX) > Math.abs(diferencaY) * 1.5) {
    if (diferencaX < 0 && pagina < TOTAL_PAGINAS) {
      mudarPagina(pagina + 1);
    }

    if (diferencaX > 0 && pagina > 1) {
      mudarPagina(pagina - 1);
    }
  }
}, { passive: true });

/* INICIALIZAÇÃO */

carregarPreferencias();

seletorMusica.value = ultimaMusica;

musica.volume = Number(volumeMusica.value);

atualizarBotaoMusica();
