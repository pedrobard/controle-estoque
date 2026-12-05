import db from "../db.js";




export async function listar(idUsuario) {
    const resultado = await db.query(`SELECT id_produto AS id, id_categoria AS "idCategoria", nome, quantidade,
     custo_medio AS "custoMedio", preco_venda_padrao AS "precoVendaPadrao",  estoque_minimo AS "estoqueMinimo", ativo,
      criado_em AS "criadoEm" FROM produtos WHERE excluido = FALSE AND id_usuario = $1 `, [idUsuario]);

    return resultado.rows;
}


export async function buscarPorId(idUsuario, id) {
    const resultado = await db.query(`SELECT id_produto AS id, id_categoria AS "idCategoria", nome, quantidade,
     custo_medio AS "custoMedio", preco_venda_padrao AS "precoVendaPadrao", estoque_minimo AS "estoqueMinimo",
     ativo, criado_em AS "criadoEm" FROM produtos WHERE id_produto = $1 AND id_usuario = $2 AND excluido = FALSE`, [id, idUsuario]);

    return resultado.rows[0];
}



export async function buscarParaAtualizacao(id, idUsuario, client) {
    const resultado = await client.query("SELECT ativo, excluido FROM produtos WHERE id_produto = $1 AND id_usuario = $2 FOR UPDATE",
         [id, idUsuario]);

    return resultado.rows[0];
}



export async function editar(id, idUsuario, dados, client) {
    const resultado = await client.query(`UPDATE produtos SET  nome = $1, id_categoria = $2, preco_venda_padrao = $3,
    estoque_minimo = $4 WHERE id_produto = $5 AND excluido = FALSE AND id_usuario = $6 RETURNING *`,
        [dados.nome, dados.idCategoria, dados.preco, dados.estoqueMinimo, id, idUsuario]);

    return resultado.rows[0];
}


export async function cadastrar(idUsuario, dados, client) {
    const resultado = await client.query(`INSERT INTO produtos  (id_categoria,  nome, quantidade, custo_medio, preco_venda_padrao,
            estoque_minimo, id_usuario)  VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [dados.idCategoria, dados.nome, dados.quantidade, dados.custoMedio, dados.precoVendaPadrao, dados.estoqueMinimo, idUsuario]);

    return resultado.rows[0];
}


export async function buscarCategoriaPorId(idCategoria, idUsuario, client) {
    const resultado = await client.query(`SELECT id_categoria FROM categorias WHERE id_categoria = $1 AND id_usuario = $2 FOR KEY SHARE`,
         [idCategoria, idUsuario]);

    return resultado.rows[0];
}



export async function cadastrarEstoqueInicial(dados, client) {
    await client.query(
        `INSERT INTO movimentacoes (id_produto, tipo, quantidade, custo_unitario, custo_total_movimentacao,
         custo_medio_apos_movimentacao, quantidade_anterior, quantidade_final) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [dados.idProduto, "estoque inicial", dados.quantidade, dados.custoUnitario, dados.custoTotal, dados.custoMedio, 0, dados.quantidade]);
}

export async function alterarStatus(id, idUsuario, statusSolicitado, client) {
    const resultado = await client.query(`UPDATE produtos SET ativo = $1 WHERE id_produto = $2 AND excluido = FALSE AND id_usuario = $3 RETURNING *`,
        [statusSolicitado, id, idUsuario]);

    return resultado.rows[0];
}

export async function buscarParaExclusao(id, idUsuario, client) {
    const resultado = await client.query(`SELECT quantidade, ativo, excluido FROM produtos WHERE id_produto = $1 AND id_usuario = $2 FOR UPDATE`,
        [id, idUsuario]);

    return resultado.rows[0];
}

export async function excluir(id, idUsuario, client) {
    const resultado = await client.query(`UPDATE produtos SET excluido = TRUE WHERE id_produto = $1 AND ativo = FALSE
         AND excluido = FALSE AND id_usuario = $2 RETURNING *`,[id, idUsuario]);

    return resultado.rows[0];
}