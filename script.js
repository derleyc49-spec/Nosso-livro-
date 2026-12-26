import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";

import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

/* =====================================
   FIREBASE
===================================== */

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

/* =====================================
   CONFIGURAÇÕES GERAIS
===================================== */

const SENHA = "Alone007";
const TOTAL_PAGINAS = 300;

const MUSICAS = [
  "musica1.mp3",
  "musica2.mp3",
  "musica3.mp3",
  "musica7.mp3",
  "musica11.mp3",
  "musica14.mp3"
];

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

/* =====================================
   ELEMENTOS
===================================== */

const senhaTela = document.getElementById("senhaTela");
const loginForm = document.getElementById("loginForm");
const senhaInput = document.getElementById("senhaInput");
const loginError = document.getElementById("loginError");

const capa = document.getElementById("capa");
const livro = document.getElementById("livro");

const abrirDiario = document.getElementById("abrirDiario");
const voltarCapa = document.getElementById("voltarCapa");
const abrirConfiguracoes = document.getElementById("abrirConfiguracoes");

const configDialog = document.getElementById("configDialog");
const temaSelect = document.getElementById("temaSelect");
const molduraSelect = document.getElementById("molduraSelect");
const salvarConfiguracoes = document.getElementById("salvarConfiguracoes");

const texto = document.getElementById("texto");
const corFundo = document.getElementById("corFundo");
const corTexto = document.getElementById("corTexto");
const fonte = document.getElementById("fonte");

const paperFrame = document.getElementById("paperFrame");
const saveStatus = document.getElementById("saveStatus");

const paginaAnterior = document.getElementById("paginaAnterior");
const paginaProxima = document.getElementById("paginaProxima");
const paginaNum = document.getElementById("paginaNum");

const pesquisaForm = document.getElementById("pesquisaForm");
const buscarPagina = document.getElementById("buscarPagina");

const apagarPaginaAtual = document.getElementById("apagarPaginaAtual");
const apagarDiario = document.getElementById("apagarDiario");

const seletorMusica = document.getElementById("seletorMusica");
const musica = document.getElementById("musica");
const musicaAnterior = document.getElementById("musicaAnterior");
const musicaProxima = document.getElementById("musicaProxima");
const playMusica = document.getElementById("playMusica");
const trocarMusica = document.getElementById("trocarMusica");

const volumeMusica = document.getElementById("volumeMusica");
const volumeValor = document.getElementById("volumeValor");
const volumeIcone = document.getElementById("volumeIcone");

const toast = document.getElementById("toast");

/* =====================================
   ESTADO
===================================== */

let paginaAtual = 1;
let unsubscribePagina = null;

let carregandoPagina = false;
let alteracoesPendentes = false;
let versaoEdicao = 0;

let temporizadorSalvamento = null;
let filaSalvamento = Promise.resolve();

let indiceMusica = 0;
let temporizadorToast = null;
let navegando = false;

/* =====================================
   NOTIFICAÇÕES
===================================== */

function mostrarToast(mensagem) {
  toast.textContent = mensagem;
  toast.classList.add("show");

  clearTimeout(temporizadorToast);

  temporizadorToast = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

/* =====================================
   LOGIN
===================================== */

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (senhaInput.value === SENHA) {
    loginError.textContent = "";

    senhaTela.hidden = true;
    capa.hidden = false;

    senhaInput.value = "";
  } else {
    loginError.textContent = "Senha incorreta. Tente novamente.";
    senhaInput.value = "";
    senhaInput.focus();
  }
});

/* =====================================
   ABRIR DIÁRIO
===================================== */

abrirDiario.addEventListener("click", async () => {
  capa.hidden = true;
  livro.hidden = false;

  await carregarPagina(paginaAtual);
});

/* =====================================
   FIRESTORE
===================================== */

function referenciaPagina(numero) {
  return doc(db, "livro", `pagina_${numero}`);
}

function dadosDaPagina() {
  return {
    texto: texto.value,
    corFundo: corFundo.value,
    corTexto: corTexto.value,
    fonte: fonte.value
  };
}

function atualizarVisualPagina(dados = {}) {
  const fundo = dados.corFundo || "#f8fbff";
  const cor = dados.corTexto || "#17243a";
  const tipoFonte = dados.fonte || "DM Sans";

  corFundo.value = fundo;
  corTexto.value = cor;

  const fonteExiste = Array.from(fonte.options)
    .some(option => option.value === tipoFonte);

  fonte.value = fonteExiste ? tipoFonte : "DM Sans";

  texto.style.backgroundColor = fundo;
  texto.style.color = cor;
  texto.style.fontFamily = fonte.value;

  corFundo.parentElement.querySelector("span").style.background = fundo;
  corTexto.parentElement.querySelector("span").style.background = cor;
}

function atualizarNumeroPagina() {
  paginaNum.innerHTML = `▤ <strong>${paginaAtual}</strong> / ${TOTAL_PAGINAS}`;

  paginaAnterior.disabled = paginaAtual <= 1;
  paginaProxima.disabled = paginaAtual >= TOTAL_PAGINAS;

  paginaAnterior.style.opacity = paginaAtual <= 1 ? ".45" : "1";
  paginaProxima.style.opacity = paginaAtual >= TOTAL_PAGINAS ? ".45" : "1";
}

/* =====================================
   CARREGAR PÁGINA
===================================== */

async function carregarPagina(numero) {
  if (unsubscribePagina) {
    unsubscribePagina();
    unsubscribePagina = null;
  }

  paginaAtual = numero;

  carregandoPagina = true;
  alteracoesPendentes = false;
  versaoEdicao = 0;

  clearTimeout(temporizadorSalvamento);

  texto.value = "";
  atualizarVisualPagina({
    corFundo: "#f8fbff",
    corTexto: "#17243a",
    fonte: "DM Sans"
  });

  atualizarNumeroPagina();

  saveStatus.textContent = "Carregando página...";

  unsubscribePagina = onSnapshot(
    referenciaPagina(numero),

    (snapshot) => {
      if (numero !== paginaAtual) return;

      // Não substituir texto que ainda está sendo editado.
      if (alteracoesPendentes) return;

      carregandoPagina = true;

      if (snapshot.exists()) {
        const dados = snapshot.data();

        texto.value = dados.texto || "";

        atualizarVisualPagina(dados);
      } else {
        texto.value = "";

        atualizarVisualPagina({
          corFundo: "#f8fbff",
          corTexto: "#17243a",
          fonte: "DM Sans"
        });
      }

      carregandoPagina = false;
      saveStatus.textContent = "Salvo na nuvem";
    },

    (erro) => {
      console.error("Erro ao carregar página:", erro);
      saveStatus.textContent = "Erro ao carregar";
      mostrarToast("Não foi possível carregar esta página.");
      carregandoPagina = false;
    }
  );
}

/* =====================================
   SALVAMENTO SEGURO
===================================== */

function programarSalvamento() {
  if (carregandoPagina) return;

  alteracoesPendentes = true;
  versaoEdicao++;

  saveStatus.textContent = "Salvando...";

  clearTimeout(temporizadorSalvamento);

  temporizadorSalvamento = setTimeout(() => {
    salvarPagina();
  }, 500);
}

async function salvarPagina() {
  clearTimeout(temporizadorSalvamento);

  const tarefa = async () => {
    while (alteracoesPendentes) {
      const versaoAtual = versaoEdicao;
      const numeroPagina = paginaAtual;
      const dados = dadosDaPagina();

      saveStatus.textContent = "Salvando...";

      try {
        await setDoc(
          referenciaPagina(numeroPagina),
          dados,
          { merge: true }
        );

        // Só considera salvo se nada mudou durante a gravação.
        if (
          versaoAtual === versaoEdicao &&
          numeroPagina === paginaAtual
        ) {
          alteracoesPendentes = false;
          saveStatus.textContent = "Salvo na nuvem";
        }
      } catch (erro) {
        console.error("Erro ao salvar:", erro);

        saveStatus.textContent = "Erro ao salvar";
        mostrarToast("Erro ao salvar. Verifique sua conexão.");

        throw erro;
      }
    }
  };

  filaSalvamento = filaSalvamento.then(tarefa, tarefa);

  return filaSalvamento;
}

async function finalizarSalvamento() {
  clearTimeout(temporizadorSalvamento);

  if (alteracoesPendentes) {
    await salvarPagina();
  } else {
    await filaSalvamento;
  }
}

/* =====================================
   EVENTOS DE EDIÇÃO
===================================== */

texto.addEventListener("input", programarSalvamento);

corFundo.addEventListener("input", () => {
  if (carregandoPagina) return;

  atualizarVisualPagina({
    corFundo: corFundo.value,
    corTexto: corTexto.value,
    fonte: fonte.value
  });

  programarSalvamento();
});

corTexto.addEventListener("input", () => {
  if (carregandoPagina) return;

  atualizarVisualPagina({
    corFundo: corFundo.value,
    corTexto: corTexto.value,
    fonte: fonte.value
  });

  programarSalvamento();
});

fonte.addEventListener("change", () => {
  if (carregandoPagina) return;

  atualizarVisualPagina({
    corFundo: corFundo.value,
    corTexto: corTexto.value,
    fonte: fonte.value
  });

  programarSalvamento();
});

/* =====================================
   NAVEGAÇÃO
===================================== */

async function mudarPagina(novaPagina) {
  if (navegando) return;

  if (novaPagina < 1 || novaPagina > TOTAL_PAGINAS) return;

  navegando = true;

  try {
    await finalizarSalvamento();
    await carregarPagina(novaPagina);
  } catch (erro) {
    mostrarToast("Não foi possível salvar. Página não alterada.");
  } finally {
    navegando = false;
  }
}

paginaAnterior.addEventListener("click", () => {
  mudarPagina(paginaAtual - 1);
});

paginaProxima.addEventListener("click", () => {
  mudarPagina(paginaAtual + 1);
});

pesquisaForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const numero = Number(buscarPagina.value);

  if (
    !Number.isInteger(numero) ||
    numero < 1 ||
    numero > TOTAL_PAGINAS
  ) {
    mostrarToast("Digite um número entre 1 e 300.");
    return;
  }

  mudarPagina(numero);
  buscarPagina.value = "";
});

/* =====================================
   VOLTAR PARA A CAPA
===================================== */

voltarCapa.addEventListener("click", async () => {
  if (navegando) return;

  navegando = true;

  try {
    await finalizarSalvamento();

    if (unsubscribePagina) {
      unsubscribePagina();
      unsubscribePagina = null;
    }

    livro.hidden = true;
    capa.hidden = false;
  } catch (erro) {
    mostrarToast("Não foi possível salvar. Tente novamente.");
  } finally {
    navegando = false;
  }
});

/* =====================================
   CONFIGURAÇÕES VISUAIS
===================================== */

function aplicarTema(tema) {
  if (!TEMAS.includes(tema)) tema = "royal";

  document.body.dataset.theme = tema;

  temaSelect.value = tema;

  localStorage.setItem("meuDiarioTema", tema);
}

function aplicarMoldura(moldura) {
  const molduras = ["glow", "silver", "simple", "double"];

  if (!molduras.includes(moldura)) {
    moldura = "glow";
  }

  paperFrame.classList.remove(
    "frame-glow",
    "frame-silver",
    "frame-simple",
    "frame-double"
  );

  paperFrame.classList.add(`frame-${moldura}`);

  molduraSelect.value = moldura;

  localStorage.setItem("meuDiarioMoldura", moldura);
}

function carregarPreferencias() {
  const temaSalvo = localStorage.getItem("meuDiarioTema") || "royal";
  const molduraSalva = localStorage.getItem("meuDiarioMoldura") || "glow";

  aplicarTema(temaSalvo);
  aplicarMoldura(molduraSalva);
}

carregarPreferencias();

abrirConfiguracoes.addEventListener("click", () => {
  temaSelect.value = localStorage.getItem("meuDiarioTema") || "royal";
  molduraSelect.value = localStorage.getItem("meuDiarioMoldura") || "glow";

  configDialog.showModal();
});

salvarConfiguracoes.addEventListener("click", () => {
  aplicarTema(temaSelect.value);
  aplicarMoldura(molduraSelect.value);

  configDialog.close();

  mostrarToast("Configurações guardadas.");
});

/* =====================================
   APAGAR SOMENTE A PÁGINA ATUAL
===================================== */

apagarPaginaAtual.addEventListener("click", async () => {
  const confirmar = confirm(
    `Deseja apagar somente o texto da página ${paginaAtual}?\n\nA cor da página e a fonte serão mantidas. Esta ação não pode ser desfeita.`
  );

  if (!confirmar) return;

  apagarPaginaAtual.disabled = true;

  try {
    // Impede que uma gravação pendente restaure o texto apagado.
    clearTimeout(temporizadorSalvamento);
    await finalizarSalvamento();

    const dadosAtuais = dadosDaPagina();

    await setDoc(
      referenciaPagina(paginaAtual),
      {
        ...dadosAtuais,
        texto: ""
      },
      { merge: true }
    );

    carregandoPagina = true;
    alteracoesPendentes = false;
    versaoEdicao++;

    texto.value = "";

    saveStatus.textContent = "Página limpa e salva";

    carregandoPagina = false;

    configDialog.close();

    mostrarToast(`Texto da página ${paginaAtual} apagado.`);
  } catch (erro) {
    console.error("Erro ao apagar página:", erro);
    mostrarToast("Não foi possível apagar a página.");
    carregandoPagina = false;
  } finally {
    apagarPaginaAtual.disabled = false;
  }
});

/* =====================================
   APAGAR TODO O DIÁRIO
===================================== */

apagarDiario.addEventListener("click", async () => {
  const primeiraConfirmacao = confirm(
    "ATENÇÃO!\n\nVocê está prestes a apagar o conteúdo das 300 páginas do diário.\n\nEsta ação não pode ser desfeita.\n\nDeseja continuar?"
  );

  if (!primeiraConfirmacao) return;

  const segundaConfirmacao = confirm(
    "Confirma definitivamente a exclusão de todo o diário?\n\nRecomendamos ter uma cópia de segurança antes de continuar."
  );

  if (!segundaConfirmacao) return;

  apagarDiario.disabled = true;
  apagarPaginaAtual.disabled = true;

  try {
    clearTimeout(temporizadorSalvamento);

    await finalizarSalvamento();

    // Impede que o listener antigo sobrescreva a tela durante a exclusão.
    if (unsubscribePagina) {
      unsubscribePagina();
      unsubscribePagina = null;
    }

    alteracoesPendentes = false;
    versaoEdicao++;

    // Exclui em grupos pequenos para evitar excesso de operações simultâneas.
    for (let inicio = 1; inicio <= TOTAL_PAGINAS; inicio += 30) {
      const fim = Math.min(inicio + 29, TOTAL_PAGINAS);

      const operacoes = [];

      for (let numero = inicio; numero <= fim; numero++) {
        operacoes.push(deleteDoc(referenciaPagina(numero)));
      }

      await Promise.all(operacoes);

      saveStatus.textContent = `Apagando ${fim} de ${TOTAL_PAGINAS}...`;
    }

    carregandoPagina = true;

    texto.value = "";

    atualizarVisualPagina({
      corFundo: "#f8fbff",
      corTexto: "#17243a",
      fonte: "DM Sans"
    });

    carregandoPagina = false;

    configDialog.close();

    mostrarToast("Todo o conteúdo do diário foi apagado.");

    await carregarPagina(paginaAtual);
  } catch (erro) {
    console.error("Erro ao apagar diário:", erro);

    mostrarToast(
      "A exclusão não foi concluída. Verifique a conexão e o Firebase."
    );

    await carregarPagina(paginaAtual);
  } finally {
    apagarDiario.disabled = false;
    apagarPaginaAtual.disabled = false;
  }
});

/* =====================================
   MÚSICA
===================================== */

function atualizarBotaoMusica() {
  playMusica.textContent = musica.paused ? "▶" : "Ⅱ";

  playMusica.setAttribute(
    "aria-label",
    musica.paused ? "Reproduzir música" : "Pausar música"
  );
}

function atualizarSeletorMusica() {
  seletorMusica.value = MUSICAS[indiceMusica];
}

async function reproduzirMusica() {
  try {
    await musica.play();
    atualizarBotaoMusica();
  } catch (erro) {
    console.error("Erro ao reproduzir música:", erro);
    mostrarToast("Não foi possível reproduzir. Toque em play novamente.");
    atualizarBotaoMusica();
  }
}

function selecionarMusica(indice, iniciar = true) {
  indiceMusica = (indice + MUSICAS.length) % MUSICAS.length;

  const arquivo = MUSICAS[indiceMusica];

  atualizarSeletorMusica();

  musica.src = arquivo;
  musica.load();

  if (iniciar) {
    reproduzirMusica();
  } else {
    atualizarBotaoMusica();
  }
}

playMusica.addEventListener("click", () => {
  if (musica.paused) {
    reproduzirMusica();
  } else {
    musica.pause();
    atualizarBotaoMusica();
  }
});

musicaAnterior.addEventListener("click", () => {
  selecionarMusica(indiceMusica - 1);
});

musicaProxima.addEventListener("click", () => {
  selecionarMusica(indiceMusica + 1);
});

trocarMusica.addEventListener("click", () => {
  selecionarMusica(indiceMusica + 1);
});

seletorMusica.addEventListener("change", () => {
  const novoIndice = MUSICAS.indexOf(seletorMusica.value);

  if (novoIndice !== -1) {
    selecionarMusica(novoIndice);
  }
});

/* =====================================
   AVANÇO AUTOMÁTICO DAS MÚSICAS
===================================== */

musica.addEventListener("ended", () => {
  selecionarMusica(indiceMusica + 1);
});

musica.addEventListener("play", atualizarBotaoMusica);
musica.addEventListener("pause", atualizarBotaoMusica);

/* =====================================
   VOLUME — 0% A 100%
===================================== */

function atualizarVolume(valor) {
  const volume = Math.max(0, Math.min(1, Number(valor)));

  musica.volume = volume;

  volumeMusica.value = String(volume);

  const porcentagem = Math.round(volume * 100);

  volumeValor.textContent = `${porcentagem}%`;

  volumeIcone.textContent =
    volume === 0 ? "🔇" :
    volume < 0.4 ? "🔉" : "🔊";

  localStorage.setItem("meuDiarioVolume", String(volume));
}

function carregarVolume() {
  const volumeSalvo = localStorage.getItem("meuDiarioVolume");

  const volumeInicial =
    volumeSalvo === null ? 0.4 : Number(volumeSalvo);

  atualizarVolume(
    Number.isFinite(volumeInicial) ? volumeInicial : 0.4
  );
}

volumeMusica.addEventListener("input", () => {
  atualizarVolume(volumeMusica.value);
});

volumeMusica.addEventListener("change", () => {
  atualizarVolume(volumeMusica.value);
});

carregarVolume();

/* =====================================
   DESLIZAR PARA TROCAR DE PÁGINA
===================================== */

let inicioToqueX = 0;
let inicioToqueY = 0;

paperFrame.addEventListener("touchstart", (event) => {
  inicioToqueX = event.changedTouches[0].screenX;
  inicioToqueY = event.changedTouches[0].screenY;
}, { passive: true });

paperFrame.addEventListener("touchend", (event) => {
  const fimX = event.changedTouches[0].screenX;
  const fimY = event.changedTouches[0].screenY;

  const diferencaX = fimX - inicioToqueX;
  const diferencaY = fimY - inicioToqueY;

  // Evita interpretar rolagem vertical como navegação.
  if (Math.abs(diferencaX) < 80) return;
  if (Math.abs(diferencaY) > Math.abs(diferencaX)) return;

  if (diferencaX < 0) {
    mudarPagina(paginaAtual + 1);
  } else {
    mudarPagina(paginaAtual - 1);
  }
}, { passive: true });

/* =====================================
   INICIALIZAÇÃO
===================================== */

atualizarNumeroPagina();
atualizarBotaoMusica();
atualizarSeletorMusica();

console.log("Meu Diário iniciado com sucesso.");
