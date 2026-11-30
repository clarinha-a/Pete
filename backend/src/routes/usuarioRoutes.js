const express = require('express');
const router = express.Router();

const usuarioController = require('../controllers/usuarioController');
const autenticar = require('../middlewares/authMiddleware');

// Cadastro
router.post('/', usuarioController.cadastrar);

// Login
router.post('/login', usuarioController.login);

// Perfil do usuário autenticado
router.get('/me', autenticar, usuarioController.perfil);

module.exports = router;