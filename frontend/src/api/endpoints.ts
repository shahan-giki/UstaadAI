import { http } from './client';
import type {
  AppConfig,
  Business,
  EmployeeProgress,
  EmployeeSummary,
  Industry,
  Language,
  Overview,
  Policy,
  PolicyLookup,
  PracticePriority,
  Scenario,
  ScenarioStatus,
  ScenarioType,
  StaffInvite,
  SessionResult,
  SessionStart,
  TurnResult,
  User,
} from './types';

export const api = {
  config: () => http.get<AppConfig>('/config'),

  // auth
  login: (email: string, password: string) => http.post<{ user: User }>('/auth/login', { email, password }),
  loginPin: (shop: string, pin: string) => http.post<{ user: User }>('/auth/pin', { shop, pin }),
  register: (body: FormData) => http.post<{ user: User; staff: User[] }>('/auth/register', body),
  uploadMyPhoto: (file: File) => {
    const fd = new FormData();
    fd.append('photo', file);
    return http.post<{ user: User }>('/auth/me/photo', fd);
  },
  logout: () => http.post<null>('/auth/logout'),
  me: () => http.get<{ user: User }>('/auth/me'),
  setLanguage: (preferredLanguage: Language) => http.patch<{ user: User }>('/auth/me', { preferredLanguage }),

  // owner
  business: () => http.get<{ business: Business }>('/business'),
  updateBusiness: (patch: { name?: string; industry?: Industry; city?: string }) => http.patch<{ business: Business }>('/business', patch),
  uploadLogo: (file: File) => {
    const fd = new FormData();
    fd.append('logo', file);
    return http.post<{ business: Business }>('/business/logo', fd);
  },
  policies: () => http.get<{ policies: Policy[] }>('/policies'),
  addPolicy: (title: string, text: string) => http.post<{ policy: Policy }>('/policies', { title, text }),
  uploadPolicy: (file: File, title: string) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('title', title);
    return http.post<{ policy: Policy }>('/policies/upload', fd);
  },
  deletePolicy: (id: string) => http.del<null>(`/policies/${id}`),

  scenarioTypes: () => http.get<{ types: ScenarioType[] }>('/scenarios/types'),
  scenarios: (status?: ScenarioStatus) => http.get<{ scenarios: Scenario[] }>(`/scenarios${status ? `?status=${status}` : ''}`),
  generateScenarios: (count: number, type?: string) => http.post<{ scenarios: Scenario[] }>('/scenarios/generate', { count, type }),
  incidentScenario: (incident: string) => http.post<{ scenario: Scenario }>('/scenarios/incident', { incident }),
  editScenario: (id: string, patch: Partial<Pick<Scenario, 'title' | 'situation_ur' | 'situation_roman' | 'expected_behaviour'>> & { persona?: Scenario['persona'] }) =>
    http.patch<{ scenario: Scenario }>(`/scenarios/${id}`, patch),
  approveScenario: (id: string) => http.post<{ scenario: Scenario }>(`/scenarios/${id}/approve`),
  rejectScenario: (id: string) => http.post<{ scenario: Scenario }>(`/scenarios/${id}/reject`),

  employees: () => http.get<{ employees: EmployeeSummary[] }>('/employees'),
  addEmployee: (body: { name: string; email: string; jobTitle?: string; preferredLanguage: Language }) => http.post<{ employee: User }>('/employees', body),
  uploadStaffPhoto: (id: string, file: File) => {
    const fd = new FormData();
    fd.append('photo', file);
    return http.post<{ employee: User }>(`/employees/${id}/photo`, fd);
  },
  employeeProgress: (id: string) => http.get<EmployeeProgress>(`/employees/${id}/progress`),
  confirmReadiness: (id: string, status: 'ready' | 'needs_more_training') => http.post<{ employee: User }>(`/employees/${id}/readiness`, { status }),
  requestRetry: (id: string, scenarioId: string, note: string) => http.post<{ scenarioId: string; note: string }>(`/employees/${id}/retry`, { scenarioId, note }),
  staffInvite: (id: string, origin: string) => http.post<{ invite: StaffInvite }>(`/employees/${id}/invite`, { origin }),
  newStaffPin: (id: string, origin: string) => http.post<{ invite: StaffInvite }>(`/employees/${id}/invite/new-pin`, { origin }),
  priorities: () => http.get<{ priorities: PracticePriority[] }>('/practice/priorities'),
  lookupPolicy: (message: string) => http.post<PolicyLookup>('/policies/lookup', { message }),
  overview: () => http.get<Overview>('/reports/overview'),

  // employee
  trainingScenarios: () => http.get<{ scenarios: Scenario[] }>('/training/scenarios'),
  startSession: (scenarioId: string, inputMode: 'text' | 'voice' | 'video') => http.post<SessionStart>('/training/sessions', { scenarioId, mode: 'urdu_roleplay', inputMode }),
  startEnglish: (scenarioId: string | undefined, inputMode: 'text' | 'voice' | 'video') => http.post<SessionStart>('/english/sessions', { scenarioId, inputMode }),
  help: (message: string, history: { role: 'user' | 'assistant'; text: string }[]) =>
    http.post<{ reply: { display_text: string; speak_text: string } }>('/help/chat', { message, history }),
  sessionState: (id: string) => http.get<SessionResult>(`/training/sessions/${id}`),
  sendTurn: (id: string, text: string, voice?: boolean) => http.post<TurnResult>(`/training/sessions/${id}/turn`, { text, voice }),
  sendAudio: (id: string, audio: Blob) => {
    const fd = new FormData();
    fd.append('audio', audio, 'turn.webm');
    return http.post<TurnResult>(`/training/sessions/${id}/turn`, fd);
  },
  setSessionLanguage: (id: string, language: 'ur' | 'roman_ur') => http.patch<null>(`/training/sessions/${id}/language`, { language }),
  attachVideo: (id: string, video: Blob) => {
    const fd = new FormData();
    fd.append('video', video, 'practice.webm');
    return http.post<{ videoUrl: string }>(`/training/sessions/${id}/video`, fd);
  },
  finish: (id: string) => http.post<SessionResult>(`/training/sessions/${id}/finish`),
  result: (id: string) => http.get<SessionResult>(`/training/sessions/${id}/result`),
  tts: (text: string, lang: 'ur' | 'en') => http.post<{ audioUrl: string }>('/voice/tts', { text, lang }),
};
