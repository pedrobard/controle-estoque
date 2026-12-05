import { rateLimit } from "express-rate-limit";

const limitarTentativasCadastro = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,

    standardHeaders: true,
    legacyHeaders: false,

    handler: (req, res) => {
        return res.status(429).json({ erro: "Muitas tentativas de cadastro. Tente novamente mais tarde."});
    }
});

export default limitarTentativasCadastro;