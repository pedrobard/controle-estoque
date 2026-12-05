import express from "express";
import * as produtosController from "../controllers/produtos.controller.js";
import { validarCorpoRequisicao } from "../middlewares/validar-corpo-requisicao.middleware.js";
import { verificarAutenticacao } from "../middlewares/verificar-autenticacao.middleware.js";
import { verificarContaDemo } from "../middlewares/verificar-conta-demo.middleware.js";

const router = express.Router();

router.use(verificarAutenticacao);

router.get("/", produtosController.listar);

router.get("/:id", produtosController.buscarPorId);

router.post("/", verificarContaDemo, validarCorpoRequisicao, produtosController.cadastrar);

router.patch("/:id/status", verificarContaDemo, validarCorpoRequisicao, produtosController.alterarStatus);

router.patch("/:id", verificarContaDemo, validarCorpoRequisicao, produtosController.editar);

router.delete("/:id", verificarContaDemo, produtosController.excluir);

export default router;
