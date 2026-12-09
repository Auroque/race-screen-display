type AccountDependencies = {
  findProfile: () => Promise<string | undefined>;
  findAccount: () => Promise<string | undefined>;
  createAccount: () => Promise<string>;
  saveProfile: (id: string) => Promise<void>;
};

// Um perfil ausente não significa que a conta de autenticação não existe.
// O chamador deve validar o segredo antes de executar esta função.
export async function resolveOperatorAccount(deps: AccountDependencies): Promise<string> {
  let id = await deps.findProfile() ?? await deps.findAccount();
  if (!id) {
    try {
      id = await deps.createAccount();
    } catch (error) {
      // Recupera também uma criação concorrente, sem esconder outros erros.
      id = await deps.findAccount();
      if (!id) throw error;
    }
  }
  await deps.saveProfile(id);
  return id;
}