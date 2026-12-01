
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    UserRound,
    PawPrint,
    CalendarDays,
    ShoppingBag,
    Heart,
    Plus,
    ArrowRight,
    Clock,
    MapPin,
    LogOut,
    Package,
} from 'lucide-react';

import {
    buscarMeuPerfil,
    listarMeusPets,
    listarMeusAgendamentos,
    listarMinhasCompras,
    cadastrarMeuPet,
    excluirMeuPet,
    cancelarAgendamento,
    desativarMinhaConta,
} from '../services/api';

function MinhaConta({ onAbrirAgendamento }) {
    const [perfil, setPerfil] = useState(null);
    const [pets, setPets] = useState([]);
    const [agendamentos, setAgendamentos] = useState([]);
    const [compras, setCompras] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [abaAtiva, setAbaAtiva] = useState('visao-geral');
    const [formularioAberto, setFormularioAberto] = useState(false);
    const [salvandoPet, setSalvandoPet] = useState(false);
    const [erroPet, setErroPet] = useState('');
    const [cancelandoId, setCancelandoId] = useState(null);
    const [mensagemAgendamento, setMensagemAgendamento] = useState('');
    const [modalExcluirConta, setModalExcluirConta] = useState(false);
    const [senhaExclusao, setSenhaExclusao] = useState('');
    const [erroExclusao, setErroExclusao] = useState('');
    const [excluindoConta, setExcluindoConta] = useState(false);

    const [novoPet, setNovoPet] = useState({
        nome: '',
        idade: '',
        raca: '',
        imagem: '',
    });

    const [excluindoPetId, setExcluindoPetId] = useState(null);
    const [mensagemPet, setMensagemPet] = useState('');

    useEffect(() => {
        async function carregarDados() {
            try {
                const [dadosPerfil, dadosPets, dadosAgendamentos, dadosCompras] =
                    await Promise.all([
                        buscarMeuPerfil(),
                        listarMeusPets(),
                        listarMeusAgendamentos(),
                        listarMinhasCompras(),
                    ]);

                setPerfil(dadosPerfil);
                setPets(dadosPets);
                setAgendamentos(dadosAgendamentos);
                setCompras(dadosCompras);
            } catch (error) {
                setErro(error.message);
            } finally {
                setCarregando(false);
            }
        }

        carregarDados();
    }, []);

    function sair() {
        localStorage.removeItem('token');
        window.location.href = '/login';
    }

    async function excluirConta(event) {
        event.preventDefault();
        setErroExclusao('');

        if (!senhaExclusao) {
            setErroExclusao('Informe sua senha.');
            return;
        }

        setExcluindoConta(true);

        try {
            await desativarMinhaConta(senhaExclusao);

            localStorage.removeItem('token');
            window.location.href = '/login';

        } catch (error) {
            setErroExclusao(error.message);
        } finally {
            setExcluindoConta(false);
        }
    }

    async function salvarPet(event) {
        event.preventDefault();
        setErroPet('');

        if (
            !novoPet.nome.trim() ||
            novoPet.idade === '' ||
            !novoPet.raca.trim()
        ) {
            setErroPet('Preencha o nome, a idade e a raça do pet.');
            return;
        }

        setSalvandoPet(true);

        try {
            const resultado = await cadastrarMeuPet({
                nome: novoPet.nome.trim(),
                idade: Number(novoPet.idade),
                raca: novoPet.raca.trim(),
                imagem: novoPet.imagem.trim() || null,
            });

            setPets((petsAtuais) => [...petsAtuais, resultado.pet]);

            setNovoPet({
                nome: '',
                idade: '',
                raca: '',
                imagem: '',
            });

            setFormularioAberto(false);
            setErroPet('');
        } catch (error) {
            setErroPet(error.message);
        } finally {
            setSalvandoPet(false);
        }
    }


    async function excluirPet(id) {
        const pet = pets.find((item) => item.id === id);

        const confirmar = window.confirm(
            `Tem certeza de que deseja excluir o pet ${pet?.nome}?`
        );

        if (!confirmar) return;

        setExcluindoPetId(id);
        setMensagemPet('');

        try {
            let resultado;

            try {
                resultado = await excluirMeuPet(id);
            } catch (error) {
                // Se houver agendamentos ativos, solicita confirmação
                if (error.status !== 409 || !error.dados?.precisaConfirmar) {
                    throw error;
                }

                const confirmarAgendamentos = window.confirm(error.message);

                if (!confirmarAgendamentos) return;

                // Confirma o cancelamento e a exclusão
                resultado = await excluirMeuPet(id, true);
            }

            setPets((atuais) =>
                atuais.filter((item) => item.id !== id)
            );

            setAgendamentos((atuais) =>
                atuais.map((agendamento) =>
                    String(agendamento.id_pet) === String(id) &&
                        ['Pendente', 'Confirmado'].includes(agendamento.status)
                        ? { ...agendamento, status: 'Cancelado' }
                        : agendamento
                )
            );

            setMensagemPet(
                resultado.mensagem || 'Pet excluído com sucesso!'
            );

        } catch (error) {
            setMensagemPet(error.message);
        } finally {
            setExcluindoPetId(null);
        }
    }


    async function cancelar(id) {
        const confirmar = window.confirm(
            'Tem certeza de que deseja cancelar este agendamento?'
        );

        if (!confirmar) return;

        setCancelandoId(id);
        setMensagemAgendamento('');

        try {
            const resultado = await cancelarAgendamento(id);

            setAgendamentos((atuais) =>
                atuais.map((agendamento) =>
                    agendamento.id === id
                        ? { ...agendamento, status: 'Cancelado' }
                        : agendamento
                )
            );

            setMensagemAgendamento(
                resultado.mensagem || 'Agendamento cancelado com sucesso!'
            );
        } catch (error) {
            setMensagemAgendamento(error.message);
        } finally {
            setCancelandoId(null);
        }
    }


    const itensMenu = [
        { id: 'visao-geral', nome: 'Visão geral', icone: UserRound },
        { id: 'pets', nome: 'Meus pets', icone: PawPrint },
        { id: 'agendamentos', nome: 'Agendamentos', icone: CalendarDays },
        { id: 'pedidos', nome: 'Meus pedidos', icone: ShoppingBag },
        { id: 'favoritos', nome: 'Favoritos', icone: Heart },
    ];

    function formatarData(data) {
        if (!data) return 'Data não informada';

        return new Date(data).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
        });
    }

    if (carregando) {
        return (
            <main className="min-h-[60vh] flex items-center justify-center">
                <p className="text-marrom-suave">Carregando sua conta...</p>
            </main>
        );
    }

    if (erro) {
        return (
            <main className="min-h-[60vh] flex flex-col items-center justify-center px-6">
                <p className="text-terracota font-semibold mb-4">{erro}</p>
                <Link to="/login" className="text-marrom-principal underline">
                    Fazer login novamente
                </Link>
            </main>
        );
    }

    return (
        <main className="bg-areia min-h-screen">

            {/* Boas-vindas */}
            <section className="max-w-7xl mx-auto px-6 md:px-10 pt-12 pb-10">
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
                    <div>
                        <p className="text-terracota font-semibold text-sm mb-2">
                            MINHA CONTA
                        </p>

                        <h1 className="text-3xl md:text-4xl font-bold text-marrom-escuro mb-3">
                            Olá, {perfil?.nome?.split(' ')[0]}!
                        </h1>

                        <p className="text-marrom-suave">
                            Que bom ter você por aqui. Acompanhe tudo sobre seus pets.
                        </p>
                    </div>

                    <button
                        onClick={sair}
                        className="flex items-center gap-2 text-marrom-suave hover:text-terracota transition-colors text-sm"
                    >
                        <LogOut size={17} />
                        Sair da conta
                    </button>
                </div>
            </section>

            {/* Conteúdo */}
            <section className="max-w-7xl mx-auto px-6 md:px-10 pb-20">
                <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8">

                    {/* Menu lateral */}
                    <aside className="bg-creme rounded-2xl p-5 h-fit border border-bege">
                        <div className="pb-5 mb-4 border-b border-bege">
                            <div className="w-14 h-14 rounded-full bg-terracota-claro flex items-center justify-center mb-3">
                                <UserRound size={25} className="text-marrom-principal" />
                            </div>

                            <h2 className="font-bold text-marrom-escuro">
                                {perfil?.nome}
                            </h2>

                            <p className="text-xs text-marrom-suave mt-1">
                                {perfil?.email}
                            </p>
                        </div>

                        <nav className="space-y-2">
                            {itensMenu.map((item) => {
                                const Icone = item.icone;

                                return (
                                    <button
                                        key={item.id}
                                        onClick={() => setAbaAtiva(item.id)}
                                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${abaAtiva === item.id
                                            ? 'bg-terracota-claro text-marrom-principal'
                                            : 'text-marrom-suave hover:bg-areia'
                                            }`}
                                    >
                                        <Icone size={19} />
                                        {item.nome}
                                    </button>
                                );
                            })}
                        </nav>
                    </aside>

                    {/* Área principal */}
                    <div className="space-y-8">

                        {abaAtiva === 'visao-geral' && (
                            <>
                                {/* Próximo agendamento */}
                                <section>
                                    <div className="flex items-center justify-between mb-4">
                                        <h2 className="text-xl font-bold text-marrom-escuro">
                                            Próximo agendamento
                                        </h2>
                                    </div>

                                    <div className="bg-creme border border-bege rounded-2xl p-6">
                                        {agendamentos.length > 0 ? (
                                            <div>
                                                <div className="flex items-center gap-3 mb-3">
                                                    <CalendarDays className="text-terracota" />
                                                    <span className="font-semibold">
                                                        {formatarData(agendamentos[0].data_hora)}
                                                    </span>
                                                </div>

                                                <p className="text-sm text-marrom-suave">
                                                    Status: {agendamentos[0].status}
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
                                                <div>
                                                    <div className="w-12 h-12 rounded-full bg-terracota-claro flex items-center justify-center mb-4">
                                                        <CalendarDays className="text-terracota" />
                                                    </div>

                                                    <h3 className="font-bold text-marrom-escuro mb-2">
                                                        Você ainda não tem agendamentos
                                                    </h3>

                                                    <p className="text-sm text-marrom-suave">
                                                        Agende um serviço para seu pet e acompanhe tudo por aqui.
                                                    </p>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={onAbrirAgendamento}
                                                    className="inline-flex items-center justify-center gap-2 bg-terracota hover:bg-terracota-hover text-creme px-5 py-3 rounded-full text-sm font-semibold transition-colors"
                                                >
                                                    Agendar serviço
                                                    <ArrowRight size={17} />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </section>

                                {/* Pets */}
                                <section>
                                    <div className="flex items-center justify-between mb-4">
                                        <h2 className="text-xl font-bold text-marrom-escuro">
                                            Meus pets
                                        </h2>

                                        <button
                                            onClick={() => setAbaAtiva('pets')}
                                            className="text-sm text-terracota font-semibold flex items-center gap-1"
                                        >
                                            Ver todos
                                            <ArrowRight size={16} />
                                        </button>
                                    </div>

                                    {pets.length > 0 ? (
                                        <div className="grid sm:grid-cols-2 gap-5">
                                            {pets.map((pet) => (
                                                <div
                                                    key={pet.id}
                                                    className="bg-creme border border-bege rounded-2xl p-6"
                                                >
                                                    <div className="flex items-start justify-between gap-4">
                                                        <div>
                                                            <div className="w-20 h-20 rounded-2xl overflow-hidden bg-terracota-claro flex items-center justify-center mb-3">
                                                                {pet.imagem && (
                                                                    <img
                                                                        src={pet.imagem}
                                                                        alt={`Foto de ${pet.nome}`}
                                                                        className="w-full h-full object-cover"
                                                                        onError={(e) => {
                                                                            e.currentTarget.style.display = 'none';
                                                                            e.currentTarget.nextElementSibling.style.display = 'flex';
                                                                        }}
                                                                    />
                                                                )}

                                                                <div
                                                                    className="w-full h-full items-center justify-center"
                                                                    style={{ display: pet.imagem ? 'none' : 'flex' }}
                                                                >
                                                                    <PawPrint className="text-terracota" size={30} />
                                                                </div>
                                                            </div>

                                                            <h3 className="font-bold text-marrom-escuro">
                                                                {pet.nome}
                                                            </h3>

                                                            <p className="text-sm text-marrom-suave mt-1">
                                                                {pet.raca} · {pet.idade} anos
                                                            </p>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={() => excluirPet(pet.id)}
                                                            disabled={excluindoPetId === pet.id}
                                                            className="text-sm font-semibold text-terracota hover:text-terracota-hover disabled:opacity-50"
                                                        >
                                                            {excluindoPetId === pet.id
                                                                ? 'Excluindo...'
                                                                : 'Excluir pet'}
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="bg-creme border border-bege rounded-2xl p-6 text-center">
                                            <PawPrint size={30} className="text-terracota mx-auto mb-3" />

                                            <h3 className="font-bold text-marrom-escuro mb-2">
                                                Nenhum pet cadastrado ainda
                                            </h3>

                                            <p className="text-sm text-marrom-suave">
                                                Cadastre seu primeiro companheiro para acompanhar os cuidados dele.
                                            </p>
                                        </div>
                                    )}
                                </section>

                                {/* Pedidos */}
                                <section>
                                    <h2 className="text-xl font-bold text-marrom-escuro mb-4">
                                        Pedidos recentes
                                    </h2>

                                    <div className="bg-creme border border-bege rounded-2xl p-6">
                                        {compras.length > 0 ? (
                                            <div className="space-y-4">
                                                {compras.slice(0, 3).map((compra) => (
                                                    <div
                                                        key={compra.id}
                                                        className="flex items-center justify-between gap-4 border-b border-bege pb-4 last:border-0 last:pb-0"
                                                    >
                                                        <div>
                                                            <p className="font-semibold text-marrom-escuro">
                                                                Pedido #{compra.id}
                                                            </p>

                                                            <p className="text-sm text-marrom-suave">
                                                                {formatarData(compra.data_criacao)}
                                                            </p>
                                                        </div>

                                                        <span className="font-bold text-marrom-principal">
                                                            {Number(compra.valor_total).toLocaleString('pt-BR', {
                                                                style: 'currency',
                                                                currency: 'BRL',
                                                            })}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center">
                                                <Package size={30} className="text-terracota mx-auto mb-3" />

                                                <h3 className="font-bold text-marrom-escuro mb-2">
                                                    Você ainda não fez pedidos
                                                </h3>

                                                <p className="text-sm text-marrom-suave mb-4">
                                                    Seus pedidos aparecerão aqui quando você comprar na nossa loja.
                                                </p>

                                                <Link
                                                    to="/loja"
                                                    className="inline-flex items-center gap-2 text-terracota font-semibold text-sm"
                                                >
                                                    Conhecer a loja
                                                    <ArrowRight size={16} />
                                                </Link>
                                            </div>
                                        )}
                                    </div>
                                </section>
                            </>
                        )}

                        {abaAtiva === 'pets' && (
                            <section>
                                <div className="flex items-center justify-between mb-6">
                                    <h2>Meus pets</h2> <button
                                        onClick={() => {
                                            setFormularioAberto(true);
                                            setErroPet('');
                                        }}
                                        className="flex items-center gap-2 bg-terracota text-white px-5 py-3 rounded-lg hover:bg-terracota-hover transition"
                                    >
                                        <Plus size={18} />
                                        Adicionar pet
                                    </button>
                                </div>
                                {formularioAberto && (
                                    <form
                                        onSubmit={salvarPet}
                                        className="bg-creme border border-bege rounded-2xl p-6 mb-6"
                                    >
                                        <h3 className="text-xl font-semibold text-marrom-escuro mb-5">
                                            Cadastrar novo pet
                                        </h3>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-marrom-escuro mb-2">
                                                    Nome do pet *
                                                </label>
                                                <input
                                                    type="text"
                                                    value={novoPet.nome}
                                                    onChange={(e) => setNovoPet({ ...novoPet, nome: e.target.value })}
                                                    placeholder="Ex.: Mel"
                                                    className="w-full border border-bege rounded-lg px-4 py-3 outline-none focus:border-terracota"
                                                    required
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-marrom-escuro mb-2">
                                                    Idade *
                                                </label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="1"
                                                    value={novoPet.idade}
                                                    onChange={(e) => setNovoPet({ ...novoPet, idade: e.target.value })}
                                                    placeholder="Idade em anos"
                                                    className="w-full border border-bege rounded-lg px-4 py-3 outline-none focus:border-terracota"
                                                    required
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-marrom-escuro mb-2">
                                                    Raça *
                                                </label>
                                                <input
                                                    type="text"
                                                    value={novoPet.raca}
                                                    onChange={(e) => setNovoPet({ ...novoPet, raca: e.target.value })}
                                                    placeholder="Ex.: Golden Retriever"
                                                    className="w-full border border-bege rounded-lg px-4 py-3 outline-none focus:border-terracota"
                                                    required
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-marrom-escuro mb-2">
                                                    URL da imagem (opcional)
                                                </label>
                                                <input
                                                    type="url"
                                                    value={novoPet.imagem}
                                                    onChange={(e) => setNovoPet({ ...novoPet, imagem: e.target.value })}
                                                    placeholder="https://..."
                                                    className="w-full border border-bege rounded-lg px-4 py-3 outline-none focus:border-terracota"
                                                />
                                            </div>
                                        </div>

                                        {erroPet && (
                                            <p className="text-red-600 text-sm mt-4">{erroPet}</p>
                                        )}

                                        <div className="flex justify-end gap-3 mt-6">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setFormularioAberto(false);
                                                    setErroPet('');
                                                }}
                                                className="px-5 py-3 rounded-lg text-marrom-principal hover:bg-terracota-claro transition"
                                            >
                                                Cancelar
                                            </button>

                                            <button
                                                type="submit"
                                                disabled={salvandoPet}
                                                className="px-5 py-3 rounded-lg bg-terracota text-white hover:bg-terracota-hover transition disabled:opacity-50"
                                            >
                                                {salvandoPet ? 'Salvando...' : 'Salvar pet'}
                                            </button>
                                        </div>
                                    </form>
                                )}
                                {mensagemPet && (
                                    <p className="text-sm text-marrom-principal mb-4">
                                        {mensagemPet}
                                    </p>
                                )}

                                {pets.length === 0 ? (
                                    <div className="bg-creme border border-bege rounded-2xl p-10 text-center">
                                        <PawPrint size={36} className="text-terracota mx-auto mb-4" />
                                        <h3 className="font-bold mb-2">Nenhum pet cadastrado</h3>
                                        <p className="text-sm text-marrom-suave">
                                            Seus pets cadastrados aparecerão aqui.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="grid sm:grid-cols-2 gap-5">
                                        {pets.map((pet) => (
                                            <div
                                                key={pet.id}
                                                className="bg-creme border border-bege rounded-2xl p-6"
                                            >
                                                <div className="flex items-start justify-between gap-4">
                                                    <div>
                                                        <div className="w-12 h-12 rounded-full bg-terracota-claro flex items-center justify-center mb-3">
                                                            <PawPrint className="text-terracota" size={24} />
                                                        </div>

                                                        <h3 className="font-bold text-marrom-escuro">
                                                            {pet.nome}
                                                        </h3>

                                                        <p className="text-sm text-marrom-suave mt-1">
                                                            {pet.raca} · {pet.idade} anos
                                                        </p>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() => excluirPet(pet.id)}
                                                        disabled={excluindoPetId === pet.id}
                                                        className="text-sm font-semibold text-terracota hover:text-terracota-hover disabled:opacity-50"
                                                    >
                                                        {excluindoPetId === pet.id
                                                            ? 'Excluindo...'
                                                            : 'Excluir pet'}
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        )}

                        {abaAtiva === 'agendamentos' && (
                            <section>
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                                    <div>
                                        <h2 className="text-2xl font-bold text-marrom-escuro">
                                            Meus agendamentos
                                        </h2>
                                        <p className="text-sm text-marrom-suave mt-1">
                                            Acompanhe os horários marcados para seus pets.
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={onAbrirAgendamento}
                                        className="bg-terracota hover:bg-terracota-hover text-white px-5 py-3 rounded-full text-sm font-semibold transition"
                                    >
                                        Novo agendamento
                                    </button>
                                </div>

                                {mensagemAgendamento && (
                                    <p className="mb-4 text-sm text-marrom-principal">
                                        {mensagemAgendamento}
                                    </p>
                                )}

                                {agendamentos.length === 0 ? (
                                    <div className="bg-creme border border-bege rounded-2xl p-10 text-center">
                                        <CalendarDays size={36} className="text-terracota mx-auto mb-4" />
                                        <h3 className="font-bold text-marrom-escuro mb-2">
                                            Você ainda não possui agendamentos
                                        </h3>
                                        <p className="text-sm text-marrom-suave">
                                            Quando marcar um serviço, ele aparecerá aqui.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {agendamentos.map((agendamento) => {
                                            const podeCancelar = ['Pendente', 'Confirmado'].includes(
                                                agendamento.status
                                            );

                                            return (
                                                <article
                                                    key={agendamento.id}
                                                    className="bg-creme border border-bege rounded-2xl p-6"
                                                >
                                                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-5">
                                                        <div className="flex items-center gap-3">
                                                            {agendamento.pet_imagem ? (
                                                                <img
                                                                    src={agendamento.pet_imagem}
                                                                    alt={agendamento.pet_nome}
                                                                    className="w-14 h-14 rounded-full object-cover"
                                                                />
                                                            ) : (
                                                                <div className="w-14 h-14 rounded-full bg-terracota-claro flex items-center justify-center">
                                                                    <PawPrint className="text-terracota" size={25} />
                                                                </div>
                                                            )}

                                                            <div>
                                                                <h3 className="font-bold text-lg text-marrom-escuro">
                                                                    {agendamento.pet_nome || 'Pet'}
                                                                </h3>
                                                                <p className="text-sm text-marrom-suave">
                                                                    {agendamento.pet_raca || 'Raça não informada'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className={`w-fit px-3 py-1 rounded-full text-xs font-semibold ${agendamento.status === 'Cancelado'
                                                            ? 'bg-red-100 text-red-700'
                                                            : agendamento.status === 'Concluído'
                                                                ? 'bg-green-100 text-green-700'
                                                                : 'bg-terracota-claro text-marrom-principal'
                                                            }`}>
                                                            {agendamento.status}
                                                        </span>
                                                    </div>

                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                                        <div className="flex items-center gap-3">
                                                            <PawPrint size={18} className="text-terracota" />
                                                            <div>
                                                                <p className="text-marrom-suave">Serviço</p>
                                                                <p className="font-semibold text-marrom-escuro">
                                                                    {agendamento.servico_nome || 'Não informado'}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-3">
                                                            <UserRound size={18} className="text-terracota" />
                                                            <div>
                                                                <p className="text-marrom-suave">Profissional</p>
                                                                <p className="font-semibold text-marrom-escuro">
                                                                    {agendamento.profissional_nome || 'Não informado'}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-3">
                                                            <CalendarDays size={18} className="text-terracota" />
                                                            <div>
                                                                <p className="text-marrom-suave">Data</p>
                                                                <p className="font-semibold text-marrom-escuro">
                                                                    {formatarData(agendamento.data_hora)}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-3">
                                                            <Clock size={18} className="text-terracota" />
                                                            <div>
                                                                <p className="text-marrom-suave">Horário</p>
                                                                <p className="font-semibold text-marrom-escuro">
                                                                    {new Date(agendamento.data_hora).toLocaleTimeString('pt-BR', {
                                                                        hour: '2-digit',
                                                                        minute: '2-digit',
                                                                    })}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-bege mt-5 pt-4">
                                                        <p className="font-bold text-marrom-principal">
                                                            {Number(agendamento.servico_valor || 0).toLocaleString('pt-BR', {
                                                                style: 'currency',
                                                                currency: 'BRL',
                                                            })}
                                                        </p>

                                                        {podeCancelar && (
                                                            <button
                                                                type="button"
                                                                onClick={() => cancelar(agendamento.id)}
                                                                disabled={cancelandoId === agendamento.id}
                                                                className="text-sm font-semibold text-terracota hover:text-terracota-hover disabled:opacity-50"
                                                            >
                                                                {cancelandoId === agendamento.id
                                                                    ? 'Cancelando...'
                                                                    : 'Cancelar agendamento'}
                                                            </button>
                                                        )}
                                                    </div>
                                                </article>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>
                        )}


                        {abaAtiva === 'pedidos' && (
                            <section>
                                <h2 className="text-2xl font-bold mb-5">Meus pedidos</h2>

                                <div className="bg-creme border border-bege rounded-2xl p-8">
                                    {compras.length === 0 ? (
                                        <p className="text-marrom-suave text-center">
                                            Você ainda não possui pedidos.
                                        </p>
                                    ) : (
                                        compras.map((compra) => (
                                            <div key={compra.id} className="border-b border-bege py-4">
                                                <p className="font-semibold">
                                                    Pedido #{compra.id}
                                                </p>
                                                <p className="text-sm text-marrom-suave">
                                                    {formatarData(compra.data_criacao)}
                                                </p>
                                                <p className="font-semibold mt-2">
                                                    {Number(compra.valor_total).toLocaleString('pt-BR', {
                                                        style: 'currency',
                                                        currency: 'BRL',
                                                    })}
                                                </p>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </section>
                        )}

                        {abaAtiva === 'favoritos' && (
                            <section>
                                <h2 className="text-2xl font-bold mb-5">Meus favoritos</h2>

                                <div className="bg-creme border border-bege rounded-2xl p-10 text-center">
                                    <Heart size={36} className="text-terracota mx-auto mb-4" />

                                    <h3 className="font-bold mb-2">
                                        Sua lista de favoritos está vazia
                                    </h3>

                                    <p className="text-sm text-marrom-suave">
                                        Os produtos que você favoritar aparecerão aqui.
                                    </p>

                                    <Link
                                        to="/loja"
                                        className="inline-flex items-center gap-2 text-terracota font-semibold text-sm mt-5"
                                    >
                                        Explorar produtos
                                        <ArrowRight size={16} />
                                    </Link>
                                </div>
                            </section>
                        )}


                    </div>
                </div>

                {/* Exclusão da conta */}
                <div className="max-w-7xl mx-auto px-6 pt-16 pb-12">
                    <div className="bg-creme border border-bege rounded-2xl p-6">
                        <h2 className="text-lg font-bold text-marrom-principal mb-2">
                            Zona de perigo
                        </h2>

                        <p className="text-sm text-marrom-suave mb-5">
                            Se você não deseja mais utilizar sua conta no Petê,
                            poderá desativá-la. Seus agendamentos e pedidos
                            anteriores serão preservados.
                        </p>

                        <button
                            type="button"
                            onClick={() => {
                                setSenhaExclusao('');
                                setErroExclusao('');
                                setModalExcluirConta(true);
                            }}
                            className="bg-red-700 hover:bg-red-800 text-white font-semibold px-5 py-3 rounded-xl transition"
                        >
                            Excluir minha conta
                        </button>
                    </div>
                </div>
            </section>

            {/* Modal de confirmação */}
            {modalExcluirConta && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-creme rounded-2xl p-7 max-w-md w-full shadow-xl">
                        <h2 className="text-xl font-bold text-marrom-principal mb-3">
                            Confirmar exclusão da conta
                        </h2>

                        <p className="text-sm text-marrom-suave mb-5">
                            Sua conta será desativada e você não poderá mais
                            entrar nela. Seus pedidos e agendamentos serão
                            preservados.
                        </p>

                        <form onSubmit={excluirConta}>
                            <label className="block text-sm font-semibold mb-2">
                                Digite sua senha atual
                            </label>

                            <input
                                type="password"
                                value={senhaExclusao}
                                onChange={(event) => setSenhaExclusao(event.target.value)}
                                placeholder="Sua senha"
                                required
                                className="w-full border border-bege rounded-xl px-4 py-3 outline-none focus:border-terracota mb-3"
                            />

                            {erroExclusao && (
                                <p className="text-sm text-red-700 mb-3">
                                    {erroExclusao}
                                </p>
                            )}

                            <div className="flex flex-col sm:flex-row gap-3 mt-5">
                                <button
                                    type="button"
                                    onClick={() => setModalExcluirConta(false)}
                                    disabled={excluindoConta}
                                    className="flex-1 border border-bege text-marrom-principal font-semibold px-4 py-3 rounded-xl"
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    disabled={excluindoConta}
                                    className="flex-1 bg-red-700 hover:bg-red-800 text-white font-semibold px-4 py-3 rounded-xl disabled:opacity-50"
                                >
                                    {excluindoConta ? 'Desativando...' : 'Confirmar exclusão'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </main>

    );
}

export default MinhaConta;
