import argon2 from "argon2";
import crypto from "node:crypto";
import { verify } from "otplib";
import * as usuariosRepository from "../repositories/usuarios.repository.js"


export async function login(nomeUsuario, senha) {

    if (typeof nomeUsuario !== "string" || typeof senha !== "string" || !nomeUsuario.trim() || !senha) {
        const erro = new Error("Usuário ou senha inválidos.");
        erro.status = 401;
        erro.mensagem = erro.message;
        throw erro;
    }

    const nomeUsuarioFormatado = nomeUsuario.trim().toLowerCase();

    const usuario = await usuariosRepository.buscarPorNomeUsuario(nomeUsuarioFormatado);

    if (!usuario) {
        const erro = new Error("Usuário ou senha inválidos.");
        erro.status = 401;
        erro.mensagem = erro.message;
        throw erro;
    }

    //validar senha
    const senhaValida = await argon2.verify(usuario.senha_hash, senha);

    if (!senhaValida) {
        const erro = new Error("Usuário ou senha inválidos.");
        erro.status = 401;
        erro.mensagem = erro.message;
        throw erro;
    }

    if (usuario.totp_configurado) {
        return {
            idUsuario: usuario.id_usuario,
            role: usuario.role,
            etapa: "totp"
        };
    }

    return {
        idUsuario: usuario.id_usuario,
        role: usuario.role,
        etapa: "concluida"
    };

}


export async function verificarTotp(idUsuario, codigo) {
    const chaveCriptografia = Buffer.from(process.env.TOTP_ENCRYPTION_KEY, "base64");

    if (chaveCriptografia.length !== 32) {
        throw new Error("Chave de criptografia inválida.");
    }

    const usuario = await usuariosRepository.buscarTotpPorIdUsuario(idUsuario);

    if (!usuario || !usuario.segredo_totp_cifrado) {
        const erro = new Error("Não foi possível validar o código TOTP.");
        erro.status = 401;
        erro.mensagem = erro.message;
        throw erro;
    }

    const [ivBase64, tagBase64, segredoBase64] = usuario.segredo_totp_cifrado.split(":");

    const iv = Buffer.from(ivBase64, "base64");
    const tag = Buffer.from(tagBase64, "base64");
    const segredoCifrado = Buffer.from(segredoBase64, "base64");
    let segredoTotp;

    try {
        const decifrador = crypto.createDecipheriv(
            "aes-256-gcm",
            chaveCriptografia,
            iv
        );

        decifrador.setAuthTag(tag);

        const resultado = Buffer.concat([
            decifrador.update(segredoCifrado),
            decifrador.final()
        ]);

        segredoTotp = resultado.toString("utf8");

    } catch {
        const erro = new Error("Não foi possível validar o código TOTP.");
        erro.status = 401;
        erro.mensagem = erro.message;
        throw erro;
    }

    const verificacaoTotp = await verify({
        secret: segredoTotp,
        token: codigo
    });

    if (!verificacaoTotp.valid) {
        const erro = new Error("Código TOTP inválido ou expirado.");
        erro.status = 401;
        erro.mensagem = erro.message;
        throw erro;
    }

    return { valido: true };
}


export async function cadastrarUsuario(nomeUsuario, senha, confirmarSenha) {

    if (typeof nomeUsuario !== "string" || !nomeUsuario.trim()) {
        const erro = new Error("Nome de usuário inválido.");
        erro.status = 400;
        throw erro;
    }

    const nomeUsuarioFormatado = nomeUsuario.trim().toLowerCase();

    if (!/^[a-z0-9._-]{4,30}$/.test(nomeUsuarioFormatado)) {
        const erro = new Error("O nome de usuário deve ter entre 4 e 30 caracteres e conter apenas letras, números, ponto, hífen ou sublinhado.");
        erro.status = 400;
        throw erro;
    }

    if (typeof senha !== "string" || senha.length < 8) {
        const erro = new Error("A senha deve ter pelo menos 8 caracteres.");
        erro.status = 400;
        throw erro;
    }

    if (senha !== confirmarSenha) {
        const erro = new Error("As senhas não coincidem.");
        erro.status = 400;
        throw erro;
    }

    const usuarioExistente = await usuariosRepository.buscarPorNomeUsuario(nomeUsuarioFormatado);

    if (usuarioExistente) {
        const erro = new Error("Este nome de usuário já está em uso.");
        erro.status = 409;
        throw erro;
    }

    const senhaHash = await argon2.hash(senha, { type: argon2.argon2id });

    try {
        await usuariosRepository.criarUsuario({ nomeUsuario: nomeUsuarioFormatado, senhaHash, role: "user" });

    } catch (erro) {

        if (erro.code === "23505" && erro.constraint === "uq_usuarios_nome_usuario") {
            const erroConflito = new Error("Este nome de usuário já está em uso.");
            erroConflito.status = 409;
            throw erroConflito;
        }

        throw erro;
    }
}

export async function loginDemo() {
    const usuarioDemo = await usuariosRepository.buscarPorRoleDemo();

    if (!usuarioDemo) {
        const erro = new Error("Conta de demonstração não está disponível.");
        erro.status = 500;
        throw erro;
    }

    return { idUsuario: usuarioDemo.id_usuario, role: usuarioDemo.role };
}