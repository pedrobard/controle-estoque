import express from "express";
import * as ajustesEstoqueController from "../controllers/ajustes-estoque.controller.js";
import { validarCorpoRequisicao } from "../middlewares/validar-corpo-requisicao.middleware.js";
import { verificarAutenticacao } from "../middlewares/verificar-autenticacao.middleware.js";
import { verificarContaDemo } from "../middlewares/verificar-conta-demo.middleware.js";

const router = express.Router();

router.use(verificarAutenticacao);

router.post("/", verificarContaDemo, validarCorpoRequisicao,  ajustesEstoqueController.ajustar);

export default router;