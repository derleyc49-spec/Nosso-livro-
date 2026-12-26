
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";

import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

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

// SENHA
const senhaCorreta = "Alone007";

let pagina = 1;
const total = 300;

let corFundoAtual = "#ffffff";
let corTextoAtual = "#000000";

let unsubscribePagina = null;

// ELEMENTOS
const texto = document.getElementById("texto");
const box = document.querySelector(".box");

// LOGIN
function verificarSenha() {
  const senha = document.getElementById("senhaInput").value.trim();

  if (senha === senhaCorreta) {
    document.getElementById("senhaTela").style.display = "none";
    document.getElementById("capa").style.display = "flex";
    tocarMusica();
  } else {
    alert("Senha errada 😅");
  }
}

// ABRIR LIVRO
function abrirLivro() {
  document.getElementById("capa").style.display = "none";
  document.getElementById("livro").style.display = "flex";
  carregar();
}

// SALVAR PÁGINA
async function salvarPagina() {
  try {
    await setDoc(doc(db, "livro", "pagina_" + pagina), {
      texto: texto.value,
      corFundo: corFundoAtual,
      corTexto: corTextoAtual
    });
  } catch (erro) {
    console.error("Erro ao salvar:", erro);
  }
}

texto.addEventListener("input", salvarPagina);

// CARREGAR PÁGINA
function carregar() {
  document.getElementById("paginaNum").innerText = pagina + "/" + total;

  if (unsubscribePagina) {
    unsubscribePagina();
  }

  unsubscribePagina = onSnapshot(
    doc(db, "livro", "pagina_" + pagina),
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();

        texto.value = data.texto || "";

        corFundoAtual = data.corFundo || "#ffffff";
        corTextoAtual = data.corTexto || "#000000";

        box.style.background = corFundoAtual;
        texto.style.color = corTextoAtual;

        document.getElementById("corFundo").value = corFundoAtual;
        document.getElementById("corTexto").value = corTextoAtual;
      } else {
        texto.value = "";
        corFundoAtual = "#ffffff";
        corTextoAtual = "#000000";

        box.style.background = "#ffffff";
        texto.style.color = "#000000";

        document.getElementById("corFundo").value = "#ffffff";
        document.getElementById("corTexto").value = "#000000";
      }
    },
    (erro) => {
      console.error("Erro ao carregar página:", erro);
      alert("Não foi possível carregar esta página.");
    }
  );
}

// NAVEGAÇÃO
function proxima() {
  if (pagina < total) {
    pagina++;
    carregar();
  }
}

function voltar() {
  if (pagina > 1) {
    pagina--;
    carregar();
  } else {
    if (unsubscribePagina) {
      unsubscribePagina();
      unsubscribePagina = null;
    }

    document.getElementById("livro").style.display = "none";
    document.getElementById("capa").style.display = "flex";
  }
}

// PESQUISA
function irPagina() {
  const num = parseInt(
    document.getElementById("buscarPagina").value
  );

  if (!num || num < 1 || num > total) {
    alert("Página inválida 😅");
    return;
  }

  pagina = num;
  carregar();
}

// MÚSICA
function tocarMusica() {
  const audio = document.getElementById("musica");

  if (!audio) return;

  audio.volume = 0.4;

  audio.play().catch((erro) => {
    console.log("O navegador bloqueou a reprodução automática:", erro);
  });
}

// TROCAR MÚSICA
function trocarMusica() {
  const audio = document.getElementById("musica");
  const seletor = document.getElementById("seletorMusica");

  if (!audio || !seletor) return;

  const novaMusica = seletor.value;

  audio.pause();
  audio.src = novaMusica;
  audio.load();
  audio.volume = 0.4;

  audio.play().catch((erro) => {
    console.error("Não foi possível tocar a música:", erro);
    alert("Não foi possível reproduzir esta música.");
  });
}

// APAGAR TODO O DIÁRIO
async function apagarDiario() {
  const confirmar = confirm(
    "ATENÇÃO!\n\nTem certeza de que deseja apagar TODO o diário?\n\nAs 300 páginas serão excluídas permanentemente do Firebase."
  );

  if (!confirmar) return;

  const botao = document.querySelector(".apagar-diario");

  botao.disabled = true;
  botao.innerText = "APAGANDO...";

  try {
    if (unsubscribePagina) {
      unsubscribePagina();
      unsubscribePagina = null;
    }

    for (let inicio = 1; inicio <= total; inicio += 30) {
      const fim = Math.min(inicio + 29, total);
      const exclusoes = [];

      for (let i = inicio; i <= fim; i++) {
        exclusoes.push(
          deleteDoc(doc(db, "livro", "pagina_" + i))
        );
      }

      await Promise.all(exclusoes);
    }

    pagina = 1;
    texto.value = "";

    corFundoAtual = "#ffffff";
    corTextoAtual = "#000000";

    box.style.background = "#ffffff";
    texto.style.color = "#000000";

    document.getElementById("paginaNum").innerText = "1/" + total;

    alert("Todo o diário foi apagado com sucesso.");

  } catch (erro) {
    console.error("Erro ao apagar o diário:", erro);
    alert("Não foi possível apagar tudo. Verifique as permissões do Firebase.");
  } finally {
    botao.disabled = false;
    botao.innerText = "APAGAR TODO O DIÁRIO";
  }
}

// CORES
document.getElementById("corFundo").oninput = (e) => {
  corFundoAtual = e.target.value;
  box.style.background = corFundoAtual;
  salvarPagina();
};

document.getElementById("corTexto").oninput = (e) => {
  corTextoAtual = e.target.value;
  texto.style.color = corTextoAtual;
  salvarPagina();
};

// FONTE
document.getElementById("fonte").onchange = (e) => {
  texto.style.fontFamily = e.target.value;
};

// SWIPE
let startX = 0;

if (box) {
  box.addEventListener("touchstart", (e) => {
    startX = e.touches[0].clientX;
  });

  box.addEventListener("touchend", (e) => {
    const endX = e.changedTouches[0].clientX;
    const diff = startX - endX;

    if (diff > 50) proxima();
    if (diff < -50) voltar();
  });
}

// FUNÇÕES GLOBAIS
window.verificarSenha = verificarSenha;
window.abrirLivro = abrirLivro;
window.proxima = proxima;
window.voltar = voltar;
window.irPagina = irPagina;
window.trocarMusica = trocarMusica;
window.apagarDiario = apagarDiario;
