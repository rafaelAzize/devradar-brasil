import type { ApplicationStatus, Seniority, WorkMode } from './types';

export const SENIORITY_LABEL: Record<Seniority, string> = {
  INTERNSHIP: 'Estágio',
  TRAINEE: 'Trainee',
  JUNIOR: 'Júnior',
  MID: 'Pleno',
  SENIOR: 'Sênior',
  UNKNOWN: 'Não informado',
};

export const WORK_MODE_LABEL: Record<WorkMode, string> = {
  REMOTE: 'Remoto',
  HYBRID: 'Híbrido',
  ONSITE: 'Presencial',
  UNKNOWN: 'A combinar',
};

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  SAVED: 'Quero aplicar',
  APPLIED: 'Candidatura enviada',
  INTERVIEW: 'Em entrevistas',
  OFFER: 'Proposta',
  REJECTED: 'Não selecionado',
  WITHDRAWN: 'Desisti',
};

export const TARGET_SENIORITIES: Seniority[] = ['INTERNSHIP', 'TRAINEE', 'JUNIOR'];
export const WORK_MODES: WorkMode[] = ['REMOTE', 'HYBRID', 'ONSITE'];

export const UFS = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA',
  'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO',
];
