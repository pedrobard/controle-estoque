
import db from "../db.js";

export async function buscarPorNomeUsuario(nomeUsuario) {
    const resultado = await db.query(`
        SELECT id_usuario, nome_usuario, senha_hash, totp_configurado, role FROM usuarios WHERE nome_usuario = $1`,
        [nomeUsuario]);

    return resultado.rows[0] || null;
}

export async function criarUsuario({ nomeUsuario, senhaHash, role = "user", segredoTotpCifrado = null, totpConfigurado = false }) {
    const resultado = await db.query(`
         INSERT INTO usuarios ( nome_usuario, senha_hash, role, segredo_totp_cifrado, totp_configurado)
        VALUES ($1, $2, $3, $4, $5) RETURNING id_usuario `,
        [nomeUsuario, senhaHash, role, segredoTotpCifrado, totpConfigurado]);

    return resultado.rows[0].id_usuario;
}

export async function buscarTotpPorIdUsuario(idUsuario) {
    const resultado = await db.query(`
        SELECT segredo_totp_cifrado, totp_configurado FROM usuarios WHERE id_usuario = $1`, [idUsuario]);

    return resultado.rows[0] || null;
}


//criar administrador inicial
export async function existeAdministrador() {
    const resultado = await db.query(` SELECT EXISTS ( SELECT 1 FROM usuarios WHERE role = 'admin') AS existe`);

    return resultado.rows[0].existe;
}

export async function buscarPorRoleDemo() {
    const resultado = await db.query("SELECT id_usuario, role FROM usuarios WHERE role ='demo' LIMIT 1")

    return resultado.rows[0] || null
}