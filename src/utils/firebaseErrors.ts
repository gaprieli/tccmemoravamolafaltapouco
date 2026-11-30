import { FirebaseError } from 'firebase/app';

const messages: Record<string, string> = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/invalid-email': 'Digite um e-mail válido.',
  'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
  'auth/weak-password': 'A senha deve ter pelo menos 6 caracteres.',
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos e tente novamente.',
  'auth/network-request-failed': 'Não foi possível conectar. Verifique sua internet.',
  'auth/requires-recent-login': 'Por segurança, entre novamente antes de excluir a conta.',
  'permission-denied': 'Você não possui permissão para realizar esta ação.',
};

export function friendlyFirebaseError(error: unknown): string {
  if (error instanceof FirebaseError) {
    return messages[error.code] ?? 'Não foi possível concluir a operação. Tente novamente.';
  }
  if (error instanceof Error && error.message) return error.message;
  return 'Ocorreu um erro inesperado. Tente novamente.';
}
