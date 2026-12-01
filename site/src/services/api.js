
const API_URL = 'http://localhost:3333';

export async function cadastrarUsuario(dados) {
  const resposta = await fetch(`${API_URL}/usuarios`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dados),
  });

  const dadosResposta = await resposta.json();

  if (!resposta.ok) {
  const erro = new Error(
    dados.mensagem || 'Erro ao realizar a solicitação.'
  );

  erro.status = resposta.status;
  erro.dados = dados;

  throw erro;
}

  return dadosResposta;
}

export async function loginUsuario(dados) {
  const resposta = await fetch(`${API_URL}/usuarios/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dados),
  });

  const dadosResposta = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dadosResposta.mensagem || 'Erro ao realizar login.');
  }

  localStorage.setItem('token', dadosResposta.token);

  return dadosResposta;
}


export async function listarProdutos() {
  const resposta = await fetch(`${API_URL}/produtos`);

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.mensagem || 'Erro ao carregar produtos.');
  }

  return dados;
}

export async function listarServicos() {
  const resposta = await fetch(`${API_URL}/servicos`);

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.mensagem || 'Erro ao carregar serviços.');
  }

  return dados;
}


export async function listarProfissionais() {
  const resposta = await fetch(`${API_URL}/profissionais`);
  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.mensagem || 'Erro ao carregar profissionais.');
  }

  return dados;
}


// Listar produtos mais vendidos
export async function listarProdutosMaisVendidos() {
  const resposta = await fetch(`${API_URL}/produtos/mais-vendidos`);
  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.mensagem || 'Erro ao carregar os produtos mais vendidos.');
  }

  return dados;
}


// Realizar requisições que precisam de autenticação
async function requisicaoAutenticada(endpoint, opcoes = {}) {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Você precisa fazer login novamente.');
  }

  const resposta = await fetch(`${API_URL}${endpoint}`, {
    ...opcoes,
    headers: {
      ...opcoes.headers,
      Authorization: `Bearer ${token}`,
    },
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(
      dados.mensagem || 'Erro ao realizar a solicitação.'
    );
  }

  return dados;
}


// Buscar dados do usuário conectado
export async function buscarMeuPerfil() {
  return requisicaoAutenticada('/usuarios/me');
}

// Listar pets do usuário conectado
export async function listarMeusPets() {
  return requisicaoAutenticada('/pets');
}


// Cadastrar um pet para o usuário conectado
export async function cadastrarMeuPet(dados) {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Você precisa fazer login novamente.');
  }

  const resposta = await fetch(`${API_URL}/pets`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(dados),
  });

  const resultado = await resposta.json();

  if (!resposta.ok) {
    throw new Error(
      resultado.mensagem || resultado.erro || 'Erro ao cadastrar pet.'
    );
  }
  return resultado;
}

// Excluir um pet do usuário conectado
export async function excluirMeuPet(id, confirmarCancelamento = false) {
  return requisicaoAutenticada(`/pets/${id}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ confirmarCancelamento }),
  });
}

// Listar agendamentos do usuário conectado
export async function listarMeusAgendamentos() {
  return requisicaoAutenticada('/agendamentos');
}


// Cadastrar um agendamento para o usuário conectado
export async function cadastrarAgendamento(dados) {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Você precisa fazer login novamente.');
  }

  const resposta = await fetch(`${API_URL}/agendamentos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(dados),
  });

  const resultado = await resposta.json();

  if (!resposta.ok) {
    throw new Error(
      resultado.mensagem || 'Erro ao realizar agendamento.'
    );
  }

  return resultado;
}


// Listar compras do usuário conectado
export async function listarMinhasCompras() {
  return requisicaoAutenticada('/compras');
}

export async function listarHorariosDisponiveis(idProfissional, data) {
  const resposta = await fetch(
    `${API_URL}/disponibilidades/profissional/${idProfissional}/horarios?data=${data}`
  );

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.mensagem || 'Erro ao consultar horários.');
  }

  return dados;
}


export async function cancelarAgendamento(id) {
  const token = localStorage.getItem('token');

  const resposta = await fetch(`${API_URL}/agendamentos/${id}/cancelar`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(dados.mensagem || 'Erro ao cancelar agendamento.');
  }

  return dados;
}

// Desativar a conta do usuário conectado
export async function desativarMinhaConta(senha) {
  return requisicaoAutenticada('/usuarios/me', {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ senha }),
  });
}