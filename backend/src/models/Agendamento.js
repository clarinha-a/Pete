
const pool = require('../config/database');

const Agendamento = {
    // Criar um agendamento
   async criar(data_hora, status, id_usuario, id_pet, id_servico, id_profissional) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Evita que duas reservas do mesmo profissional
        // sejam processadas simultaneamente.
        await client.query(
            'SELECT pg_advisory_xact_lock(1, $1)',
            [id_profissional]
        );

        // Verifica se já existe um agendamento
        // que ocupa esse intervalo de uma hora.
        const conflito = await client.query(
            `SELECT id
             FROM agendamento
             WHERE id_profissional = $1
               AND status IN ('Pendente', 'Confirmado')
               AND data_hora < $2::timestamp + INTERVAL '1 hour'
               AND data_hora + INTERVAL '1 hour' > $2::timestamp
             LIMIT 1`,
            [id_profissional, data_hora]
        );

        if (conflito.rows.length > 0) {
            const erro = new Error('Este horário já foi reservado.');
            erro.code = 'SLOT_OCUPADO';
            throw erro;
        }

        const resultado = await client.query(
            `INSERT INTO agendamento
             (data_hora, status, id_usuario, id_pet, id_servico, id_profissional)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [data_hora, status, id_usuario, id_pet, id_servico, id_profissional]
        );

        await client.query('COMMIT');

        return resultado.rows[0];

    } catch (erro) {
        await client.query('ROLLBACK');
        throw erro;

    } finally {
        client.release();
    }
},

    // Listar agendamentos de um usuário
    
async listarPorUsuario(id_usuario) {
    const resultado = await pool.query(
        `SELECT
            a.id,
            a.data_hora,
            a.status,
            a.id_pet,
            a.id_servico,
            a.id_profissional,
            p.nome AS pet_nome,
            p.raca AS pet_raca,
            p.imagem AS pet_imagem,
            s.nome AS servico_nome,
            s.valor AS servico_valor,
            pr.nome AS profissional_nome
         FROM agendamento a
         INNER JOIN pet p
            ON p.id = a.id_pet
            AND p.id_usuario = a.id_usuario
         INNER JOIN servico s
            ON s.id = a.id_servico
         INNER JOIN profissional pr
            ON pr.id = a.id_profissional
         WHERE a.id_usuario = $1
         ORDER BY a.data_hora`,
        [id_usuario]
    );

    return resultado.rows;
},

    // Buscar um agendamento específico
    async buscarPorId(id, id_usuario) {
        const resultado = await pool.query(
            `SELECT * FROM agendamento
             WHERE id = $1 AND id_usuario = $2`,
            [id, id_usuario]
        );

        return resultado.rows[0];
    },

    // Atualizar um agendamento
    async atualizar(id, data_hora, status, id_usuario) {
        const resultado = await pool.query(
            `UPDATE agendamento
             SET data_hora = $1, status = $2
             WHERE id = $3 AND id_usuario = $4
             RETURNING *`,
            [data_hora, status, id, id_usuario]
        );

        return resultado.rows[0];
    },


    // Cancelar agendamento sem apagar o histórico
    async cancelar(id, id_usuario) {
        const resultado = await pool.query(
            `UPDATE agendamento
             SET status = 'Cancelado'
             WHERE id = $1
               AND id_usuario = $2
               AND status IN ('Pendente', 'Confirmado')
             RETURNING *`,
            [id, id_usuario]
        );

        return resultado.rows[0];
    },


    // Excluir um agendamento
    async excluir(id, id_usuario) {
        const resultado = await pool.query(
            `DELETE FROM agendamento
             WHERE id = $1 AND id_usuario = $2
             RETURNING *`,
            [id, id_usuario]
        );

        return resultado.rows[0];
    }
};

module.exports = Agendamento;
