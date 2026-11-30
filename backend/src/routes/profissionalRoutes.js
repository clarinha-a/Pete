
const express = require('express');
const router = express.Router();

const profissionalController = require('../controllers/profissionalController');
const validarDados = require('../middlewares/validarDados');
const validarId = require('../middlewares/validarId');
const autenticar = require('../middlewares/authMiddleware');

// Listagem pública para o agendamento
router.get('/', profissionalController.listar);
router.get('/:id', validarId, profissionalController.buscar);

// Operações que exigem login
router.post(
    '/',
    autenticar,
    validarDados(['nome', 'email']),
    profissionalController.cadastrar
);

router.put(
    '/:id',
    autenticar,
    validarId,
    validarDados(['nome', 'email']),
    profissionalController.atualizar
);

router.delete(
    '/:id',
    autenticar,
    validarId,
    profissionalController.excluir
);

module.exports = router;
