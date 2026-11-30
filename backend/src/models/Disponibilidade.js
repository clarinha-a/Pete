
const pool = require('../config/database');

const Disponibilidade = {
    // Cadastrar disponibilidade
    async criar(id_profissional, dia_semana, hora_inicio, hora_fim) {
        const resultado = await pool.query(
            `INSERT INTO disponibilidade_profissional
             (id_profissional, dia_semana, hora_inicio, hora_fim)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [id_profissional, dia_semana, hora_inicio, hora_fim]
        );

        return resultado.rows[0];
    },

    // Listar disponibilidades de um profissional
    async listarPorProfissional(id_profissional) {
        const resultado = await pool.query(
            `SELECT * FROM disponibilidade_profissional
             WHERE id_profissional = $1
             ORDER BY dia_semana, hora_inicio`,
            [id_profissional]
        );

        return resultado.rows;
    },

    // Buscar disponibilidade por ID
    async buscarPorId(id) {
        const resultado = await pool.query(
            `SELECT * FROM disponibilidade_profissional
             WHERE id = $1`,
            [id]
        );

        return resultado.rows[0];
    },

    // Atualizar disponibilidade
    async atualizar(id, dia_semana, hora_inicio, hora_fim) {
        const resultado = await pool.query(
            `UPDATE disponibilidade_profissional
             SET dia_semana = $1,
                 hora_inicio = $2,
                 hora_fim = $3
             WHERE id = $4
             RETURNING *`,
            [dia_semana, hora_inicio, hora_fim, id]
        );

        return resultado.rows[0];
    },

    // Excluir disponibilidade
    async excluir(id) {
        const resultado = await pool.query(
            `DELETE FROM disponibilidade_profissional
             WHERE id = $1
             RETURNING *`,
            [id]
        );

        return resultado.rows[0];
    },


    // Consultar horários livres em uma data específica
    async horariosDisponiveis(id_profissional, data) {
        const resultado = await pool.query(
            `WITH horarios AS (
                SELECT serie.inicio
                FROM disponibilidade_profissional d

                CROSS JOIN LATERAL generate_series(
                    $2::date + d.hora_inicio,
                    $2::date + d.hora_fim - INTERVAL '1 hour',
                    INTERVAL '1 hour'
                ) AS serie(inicio)

                WHERE d.id_profissional = $1
                  AND d.dia_semana = EXTRACT(DOW FROM $2::date)::integer
            )

            SELECT TO_CHAR(h.inicio, 'HH24:MI') AS horario
            FROM horarios h

            WHERE h.inicio > CURRENT_TIMESTAMP::timestamp

            AND NOT EXISTS (
                SELECT 1
                FROM bloqueio_profissional b
                WHERE b.id_profissional = $1
                  AND b.data_inicio < h.inicio + INTERVAL '1 hour'
                  AND b.data_fim > h.inicio
            )

            AND NOT EXISTS (
                SELECT 1
                FROM agendamento a
                WHERE a.id_profissional = $1
                  AND a.status IN ('Pendente', 'Confirmado')
                  AND a.data_hora < h.inicio + INTERVAL '1 hour'
                  AND a.data_hora + INTERVAL '1 hour' > h.inicio
            )

            ORDER BY h.inicio`,
            [id_profissional, data]
        );

        return resultado.rows;
    }

};

module.exports = Disponibilidade;
