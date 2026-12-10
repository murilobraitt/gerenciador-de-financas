require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const app = express();
const porta = process.env.PORT || 4000;

app.use(express.json());
app.use(express.static("public"));

const MONGO_URI = process.env.MONGO_URI;

mongoose
	.connect(MONGO_URI)
	.then(() => console.log("Conectado ao MongoDB Atlas com sucesso!"))
	.catch((err) => console.error("Erro ao conectar ao MongoDB Atlas:", err));

const transacaoSchema = new mongoose.Schema({
	descricao: {
		type: String,
		required: true,
		trim: true,
	},
	valor: {
		type: Number,
		required: true,
		min: 0.01,
	},
	tipo: {
		type: String,
		required: true,
		enum: ["entrada", "saida"],
	},
	categoria: {
		type: String,
		required: true,
		trim: true,
	},
	data: {
		type: Date,
		default: Date.now,
	},
});

const Transacao = mongoose.model("Transacao", transacaoSchema);

app.get("/transacoes", async (_req, res) => {
	try {
		const transacoes = await Transacao.find();
		res.json(transacoes);
	} catch {
		res
			.status(500)
			.json({ erro: "Erro ao buscar transações no banco de dados." });
	}
});

app.post("/transacoes", async (req, res) => {
	try {
		const { descricao, valor, tipo, categoria } = req.body;
		const novaTransacao = new Transacao({ descricao, valor, tipo, categoria });

		await novaTransacao.save();

		console.log("Gravado na nuvem com sucesso:", novaTransacao);
		res.status(201).json(novaTransacao);
	} catch {
		res.status(400).json({ erro: "Erro ao gravar dados no banco de dados." });
	}
});

app.delete("/transacoes/:id", async (req, res) => {
	try {
		const { id } = req.params;
		await Transacao.findByIdAndDelete(id);
		res.status(200).json({ mensagem: "Transação excluída com sucesso!" });
	} catch {
		res.status(400).json({ erro: "Erro ao excluir transação." });
	}
});

app.get("/teste", (_req, res) => {
	res.send("Servidor ativo e funcionando corretamente!");
});

app.listen(porta, () => {
	console.log(
		`Servidor do gerenciador de finanças rodando em http://localhost:${porta}`,
	);
});
