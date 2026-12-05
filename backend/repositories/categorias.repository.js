import db from "../db.js";

export async function listar(idUsuario, client = db) {
    const resultado = await client.query("SELECT id_categoria AS id, nome FROM categorias WHERE id_usuario = $1",
        [idUsuario]);

    return resultado.rows;
}

export async function buscarPorNome(idUsuario, nome, client = db) {
    const resultado = await client.query("SELECT id_categoria AS id, nome FROM categorias WHERE id_usuario = $1 AND LOWER(BTRIM(nome)) = LOWER(BTRIM($2))",
        [idUsuario, nome]);

    return resultado.rows[0] || null;
}

export async function buscarPorId(idUsuario, id, client = db) {
    const resultado = await client.query("SELECT id_categoria AS id, nome FROM categorias WHERE id_usuario = $1 AND id_categoria = $2 FOR UPDATE",
        [idUsuario, id]);

    return resultado.rows[0] || null;
}

export async function cadastrar(idUsuario, nome, client = db) {
    const resultado = await client.query("INSERT INTO categorias (id_usuario, nome) VALUES ($1, $2) RETURNING id_categoria AS id, nome",
        [idUsuario, nome]);

    return resultado.rows[0];
}

export async function editar(idUsuario, id, nome, client = db) {
    const resultado = await client.query("UPDATE categorias SET nome = $1 WHERE id_usuario = $2 AND id_categoria = $3 RETURNING id_categoria AS id, nome",
        [nome, idUsuario, id]);

    return resultado.rows[0];
}

export async function buscarProdutoVinculado(idUsuario, idCategoria, client = db) {
    const resultado = await client.query("SELECT id_produto FROM produtos WHERE id_usuario = $1 AND id_categoria = $2 LIMIT 1",
        [idUsuario, idCategoria]);

    return resultado.rows[0] || null;
}

export async function excluir(idUsuario, id, client = db) {
    const resultado = await client.query("DELETE FROM categorias WHERE id_usuario = $1 AND id_categoria = $2 RETURNING id_categoria AS id",
        [idUsuario, id]);

    return resultado.rows[0] || null;
}
