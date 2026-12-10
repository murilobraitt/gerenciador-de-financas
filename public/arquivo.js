const inputDescricao = document.querySelector(".input-descricao");
const inputValor = document.querySelector(".input-valor");
const selectTipo = document.querySelector(".select-tipo");
const selectCategoria = document.querySelector(".select-categoria");
const buttonAdicionar = document.querySelector(".botao-adicionar");
const formTransacao = document.querySelector(".formulario-gasto");

const elementoEntrada = document.querySelector(".valor-entrada");
const elementoSaida = document.querySelector(".valor-saida");
const elementoSaldo = document.querySelector(".valor-saldo");
const listatransacoes = document.querySelector(".lista-transacoes");

let meuGraficoPizza = null;
let transacoes = [];

async function carregarTransacoes() {
	try {
		const response = await fetch("/transacoes");
		transacoes = await response.json();
		atualizarSaldo();
		exibirHistoricoTransacoes();
		atualizarGraficoPizza();
	} catch (error) {
		console.error("Erro ao carregar transações:", error);
	}
}

function atualizarSaldo() {
	let somatorioEntrada = 0;
	let somatorioSaida = 0;

	transacoes.forEach((transacao) => {
		if (transacao.tipo === "entrada") {
			somatorioEntrada += transacao.valor;
		} else if (transacao.tipo === "saida") {
			somatorioSaida += transacao.valor;
		}
	});

	const saldo = somatorioEntrada - somatorioSaida;
	const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
	});

	elementoEntrada.innerHTML = formatadorMoeda.format(somatorioEntrada);
	elementoSaida.innerHTML = formatadorMoeda.format(somatorioSaida);
	elementoSaldo.innerHTML = formatadorMoeda.format(saldo);
}

function exibirHistoricoTransacoes() {
	listatransacoes.innerHTML = "";
	const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
	});

	transacoes.forEach((transacao) => {
		const item = document.createElement("li");
		item.classList.add(
			transacao.tipo === "entrada" ? "item-entrada" : "item-saida",
		);

		const infoDiv = document.createElement("div");

		const titulo = document.createElement("strong");
		titulo.textContent = transacao.descricao;

		const subtitulo = document.createElement("small");
		subtitulo.style.display = "block";
		subtitulo.style.color = "#94a3b8";
		subtitulo.style.fontSize = "11px";

		const dataFormatada = transacao.data
			? new Date(transacao.data).toLocaleDateString("pt-BR")
			: "";

		subtitulo.textContent = dataFormatada
			? `${transacao.categoria} • ${dataFormatada}`
			: transacao.categoria;

		infoDiv.appendChild(titulo);
		infoDiv.appendChild(subtitulo);

		const direitaDiv = document.createElement("div");
		direitaDiv.style.display = "flex";
		direitaDiv.style.alignItems = "center";
		direitaDiv.style.gap = "10px";

		const valorSpan = document.createElement("span");
		const sinal = transacao.tipo === "entrada" ? "+" : "-";
		valorSpan.textContent = `${sinal}${formatadorMoeda.format(transacao.valor)}`;

		const botaoExcluir = document.createElement("button");
		botaoExcluir.textContent = "🗑️";
		botaoExcluir.classList.add("botao-excluir");
		botaoExcluir.title = "Excluir transação";
		botaoExcluir.addEventListener("click", () => {
			excluirTransacao(transacao._id);
		});

		direitaDiv.appendChild(valorSpan);
		direitaDiv.appendChild(botaoExcluir);

		item.appendChild(infoDiv);
		item.appendChild(direitaDiv);
		listatransacoes.appendChild(item);
	});
}

function atualizarGraficoPizza() {
	const categorias = {
		Alimentacao: 0,
		Lazer: 0,
		Transporte: 0,
		Outros: 0,
	};

	transacoes.forEach((transacao) => {
		if (
			transacao.tipo === "saida" &&
			categorias[transacao.categoria] !== undefined
		) {
			categorias[transacao.categoria] += transacao.valor;
		}
	});

	const categoriasValores = Object.values(categorias);

	const canvas = document.getElementById("graficoPizza");
	const ctx = canvas.getContext("2d");

	if (meuGraficoPizza) {
		meuGraficoPizza.destroy();
	}

	meuGraficoPizza = new Chart(ctx, {
		type: "pie",
		data: {
			labels: ["Alimentação", "Lazer", "Transporte", "Outros"],
			datasets: [
				{
					data: categoriasValores,
					backgroundColor: ["#F87171", "#38bdf8", "#fbbf24", "#a78bfa"],
					borderWidth: 2,
					borderColor: "#1e293b",
				},
			],
		},
		options: {
			responsive: true,
			plugins: {
				legend: {
					position: "bottom",
					labels: { color: "#94a3b8", font: { family: "Roboto", size: 12 } },
				},
			},
		},
	});
}

async function enviarTransacaoParaServidor(event) {
	event.preventDefault(); // Evita o comportamento padrão do formulário

	const descricao = inputDescricao.value.trim();
	const valor = Number(inputValor.value);
	const tipo = selectTipo.value;
	const categoria = selectCategoria.value;

	if (descricao === "" || Number.isNaN(valor) || valor <= 0) {
		alert("Por favor, insira uma descrição válida e um valor positivo.");
		return;
	}

	const novaTransacao = { descricao, valor, tipo, categoria };

	buttonAdicionar.disabled = true;
	buttonAdicionar.textContent = "Salvando...";

	try {
		const response = await fetch("/transacoes", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify(novaTransacao),
		});

		if (response.ok) {
			inputDescricao.value = "";
			inputValor.value = "";
			await carregarTransacoes(); // Recarrega os dados do Mongo [Docs]
		} else {
			alert("Erro ao salvar transação para o servidor.");
		}
	} catch (error) {
		console.error("Erro ao conectar com o servidor:", error);
	} finally {
		buttonAdicionar.disabled = false;
		buttonAdicionar.textContent = "Adicionar Transação";
	}
}

async function excluirTransacao(id) {
	const confirmou = confirm("Tem certeza que deseja excluir esta transação?");
	if (!confirmou) return;

	try {
		const response = await fetch(`/transacoes/${id}`, {
			method: "DELETE",
		});

		if (response.ok) {
			await carregarTransacoes(); // Atualiza saldo, lista e gráfico na hora!
		} else {
			alert("Erro ao excluir transação.");
		}
	} catch (error) {
		console.error("Erro ao conectar com o servidor:", error);
	}
}

formTransacao.addEventListener("submit", enviarTransacaoParaServidor);

carregarTransacoes();
