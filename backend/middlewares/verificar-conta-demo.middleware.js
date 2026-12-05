export function verificarContaDemo(req, res, next){
    if(req.session.role === "demo"){
        return res.status(403).json({erro: "Esta operação não está disponível na conta de demonstração."})
    }

    next()
}