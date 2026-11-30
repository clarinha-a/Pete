
import { useEffect, useState } from 'react';
import { X, CalendarDays, Clock, UserRound, PawPrint } from 'lucide-react';
import {
    listarServicos,
    listarProfissionais,
    listarHorariosDisponiveis,
    listarMeusPets,
    cadastrarAgendamento,
} from '../services/api';

import './BookingModal.css';

function BookingModal({ aberto, onFechar }) {
    const [servicos, setServicos] = useState([]);
    const [profissionais, setProfissionais] = useState([]);

    const [servicoSelecionado, setServicoSelecionado] = useState('');
    const [data, setData] = useState('');
    const [profissional, setProfissional] = useState('');

    const [erro, setErro] = useState('');
    const [carregando, setCarregando] = useState(false);

    const [horarios, setHorarios] = useState([]);
    const [horarioSelecionado, setHorarioSelecionado] = useState('');
    const [carregandoHorarios, setCarregandoHorarios] = useState(false);

    const [pets, setPets] = useState([]);
    const [petSelecionado, setPetSelecionado] = useState('');
    const [salvando, setSalvando] = useState(false);

    useEffect(() => {
        if (!aberto || !data || !profissional) {
            setHorarios([]);
            setHorarioSelecionado('');
            return;
        }

        async function carregarHorarios() {
            setCarregandoHorarios(true);
            setHorarios([]);
            setHorarioSelecionado('');
            setErro('');

            try {
                const dados = await listarHorariosDisponiveis(profissional, data);
                setHorarios(dados);
            } catch (erro) {
                setErro(erro.message);
            } finally {
                setCarregandoHorarios(false);
            }
        }

        carregarHorarios();
    }, [aberto, data, profissional]);

    useEffect(() => {
        if (!aberto) return;

        async function carregarDados() {
            setCarregando(true);
            setErro('');

            try {
                const [dadosServicos, dadosProfissionais, dadosPets] = await Promise.all([
                    listarServicos(),
                    listarProfissionais(),
                    listarMeusPets(),
                ]);

                setServicos(dadosServicos);
                setProfissionais(dadosProfissionais);
                setPets(dadosPets);
            } catch (erro) {
                setErro(erro.message);
            } finally {
                setCarregando(false);
            }
        }

        carregarDados();
    }, [aberto]);

    useEffect(() => {
        if (!aberto) return;

        function fecharComEsc(evento) {
            if (evento.key === 'Escape') onFechar();
        }

        document.addEventListener('keydown', fecharComEsc);
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', fecharComEsc);
            document.body.style.overflow = '';
        };
    }, [aberto, onFechar]);

    if (!aberto) return null;

    const servicoAtual = servicos.find(
        (item) => String(item.id) === String(servicoSelecionado)
    );


    async function continuar() {
        if (
            !servicoSelecionado ||
            !petSelecionado ||
            !data ||
            !profissional ||
            !horarioSelecionado
        ) {
            setErro('Preencha todas as etapas do agendamento.');
            return;
        }

        setSalvando(true);
        setErro('');

        try {
            const resultado = await cadastrarAgendamento({
                data_hora: `${data}T${horarioSelecionado}:00`,
                id_pet: Number(petSelecionado),
                id_servico: Number(servicoSelecionado),
                id_profissional: Number(profissional),
            });

            setErro(resultado.mensagem || 'Agendamento realizado com sucesso!');
        } catch (erro) {
            setErro(erro.message);
        } finally {
            setSalvando(false);
        }
    }




    return (
        <div className="booking-overlay" onClick={onFechar}>
            <section
                className="booking-modal"
                onClick={(evento) => evento.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="booking-title"
            >
                <button
                    type="button"
                    className="booking-close"
                    onClick={onFechar}
                    aria-label="Fechar agendamento"
                >
                    <X size={22} />
                </button>

                <div className="booking-header">
                    <div className="booking-icon">
                        <PawPrint size={25} />
                    </div>

                    <p className="booking-eyebrow">
                        Cuidado especial para seu pet
                    </p>

                    <h2 id="booking-title">Agende um horário</h2>

                    <p>
                        Escolha o serviço e encontre o melhor momento para vocês.
                    </p>
                </div>


                <div className="booking-content">
                    <div className="booking-section">
                        <h3>1. Escolha o serviço</h3>

                        <select
                            className="booking-input"
                            value={servicoSelecionado}
                            onChange={(evento) => {
                                setServicoSelecionado(evento.target.value);
                                setErro('');
                            }}
                            disabled={carregando}
                        >
                            <option value="">Selecione um serviço</option>

                            {servicos.map((servico) => (
                                <option key={servico.id} value={servico.id}>
                                    {servico.nome} — {Number(servico.valor).toLocaleString(
                                        'pt-BR',
                                        { style: 'currency', currency: 'BRL' }
                                    )}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="booking-section">
                        <h3>
                            <PawPrint size={18} />
                            2. Escolha seu pet
                        </h3>

                        <select
                            className="booking-input"
                            value={petSelecionado}
                            onChange={(evento) => {
                                setPetSelecionado(evento.target.value);
                                setErro('');
                            }}
                            disabled={carregando || pets.length === 0}
                        >
                            <option value="">
                                {pets.length === 0
                                    ? 'Cadastre um pet primeiro'
                                    : 'Selecione seu pet'}
                            </option>

                            {pets.map((pet) => (
                                <option key={pet.id} value={pet.id}>
                                    {pet.nome}
                                </option>
                            ))}
                        </select>

                        {pets.length === 0 && !carregando && (
                            <p className="booking-muted">
                                Você ainda não possui pets cadastrados.
                                Cadastre um na sua conta para continuar.
                            </p>
                        )}
                    </div>

                    <div className="booking-section">
                        <h3>
                            <CalendarDays size={18} />
                            3. Escolha a data
                        </h3>

                        <input
                            type="date"
                            className="booking-input"
                            min={new Date().toLocaleDateString('en-CA')}
                            value={data}
                            onChange={(evento) => {
                                setData(evento.target.value);
                                setProfissional('');
                                setHorarioSelecionado('');
                                setErro('');
                            }}
                        />
                    </div>

                    <div className="booking-section">
                        <h3>
                            <UserRound size={18} />
                            4. Escolha o profissional
                        </h3>

                        <select
                            className="booking-input"
                            value={profissional}
                            onChange={(evento) => {
                                setProfissional(evento.target.value);
                                setErro('');
                            }}
                            disabled={!data || carregando}
                        >
                            <option value="">
                                {!data
                                    ? 'Escolha uma data primeiro'
                                    : 'Selecione um profissional'}
                            </option>

                            {profissionais.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.nome}
                                </option>
                            ))}
                        </select>
                    </div>

                    {data && profissional && (
                        <div className="booking-section">
                            <h3>
                                <Clock size={18} />
                                5. Escolha o horário
                            </h3>

                            <select
                                className="booking-input"
                                value={horarioSelecionado}
                                onChange={(evento) => {
                                    setHorarioSelecionado(evento.target.value);
                                    setErro('');
                                }}
                                disabled={carregandoHorarios || horarios.length === 0}
                            >
                                <option value="">
                                    {carregandoHorarios
                                        ? 'Carregando horários...'
                                        : horarios.length === 0
                                            ? 'Nenhum horário disponível'
                                            : 'Selecione um horário'}
                                </option>

                                {horarios.map((item) => (
                                    <option key={item.horario} value={item.horario}>
                                        {item.horario}
                                    </option>
                                ))}
                            </select>

                            {!carregandoHorarios && horarios.length === 0 && (
                                <p className="booking-muted">
                                    Não há horários disponíveis para esta data e profissional.
                                    Experimente escolher outra data.
                                </p>
                            )}
                        </div>
                    )}

                    {carregando && (
                        <p className="booking-muted">Carregando informações...</p>
                    )}

                    {erro && <p className="booking-error">{erro}</p>}

                    <button
                        type="button"
                        className="booking-submit"
                        onClick={continuar}
                        disabled={carregando || salvando}
                    >
                        {salvando ? 'Salvando agendamento...' : 'Confirmar agendamento'}
                    </button>
                </div>
            </section>
        </div>
    );
}
export default BookingModal;
