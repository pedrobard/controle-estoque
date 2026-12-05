import express from "express";
import * as categoriasController from "../controllers/categorias.controller.js";
import { validarCorpoRequisicao } from "../middlewares/validar-corpo-requisicao.middleware.js";
import {verificarAutenticacao} from "../middlewares/verificar-autenticacao.middleware.js";
import { verificarContaDemo } from "../middlewares/verificar-conta-demo.middleware.js";

const router = express.Router();

router.use(verificarAutenticacao);

router.get("/", categoriasController.listar);

router.post("/", verificarContaDemo, validarCorpoRequisicao, categoriasController.cadastrar);

router.patch("/:id",verificarContaDemo, validarCorpoRequisicao, categoriasController.editar);

router.delete("/:id",verificarContaDemo, categoriasController.excluir);

export default router;
