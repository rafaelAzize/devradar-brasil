export type Role = 'USER' | 'MODERATOR' | 'ADMIN';
export type Seniority = 'INTERNSHIP' | 'TRAINEE' | 'JUNIOR' | 'MID' | 'SENIOR' | 'UNKNOWN';
export type WorkMode = 'REMOTE' | 'HYBRID' | 'ONSITE' | 'UNKNOWN';
export type JobStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'DUPLICATE';
export type AdminQueue = JobStatus | 'REPORTED';
export type ApplicationStatus = 'SAVED' | 'APPLIED' | 'INTERVIEW' | 'OFFER' | 'REJECTED' | 'WITHDRAWN';

export type User = { id: string; name: string; email: string; role: Role; createdAt: string };

export type JobOrigin = {
  type: 'source' | 'community';
  name: string;
  url: string | null;
  kind: string;
};

export type Job = {
  id: string;
  slug: string;
  title: string;
  company: string;
  location: string | null;
  city: string | null;
  state: string | null;
  workMode: WorkMode;
  seniority: Seniority;
  noExperience: boolean;
  technologies: string[];
  salaryMin: number | null;
  salaryMax: number | null;
  applyUrl: string;
  sourceUrl: string | null;
  publishedAt: string;
  expiresAt: string | null;
  status: JobStatus;
  origin: JobOrigin;
  isFavorite?: boolean;
};

export type JobDetail = Job & { description: string; related: Job[] };

export type Paginated<T> = {
  data: T[];
  meta: { total: number; page: number; pageSize: number; totalPages: number; interpreted?: SmartQuery };
};

export type SmartQuery = {
  terms: string[];
  technologies: string[];
  seniorities: Seniority[];
  workModes: WorkMode[];
  state: string | null;
  noExperience: boolean;
};

export type Technology = { slug: string; label: string; category: string };

export type Application = {
  id: string;
  jobId: string;
  status: ApplicationStatus;
  notes: string | null;
  appliedAt: string | null;
  updatedAt: string;
  job: Job;
};

export type Alert = {
  id: string;
  name: string;
  query: string | null;
  technologies: string[];
  seniorities: Seniority[];
  workModes: WorkMode[];
  location: string | null;
  noExperienceOnly: boolean;
  active: boolean;
  createdAt: string;
  _count?: { notifications: number };
};

export type Notification = {
  id: string;
  readAt: string | null;
  createdAt: string;
  job: Job;
  alert: { id: string; name: string } | null;
};

export type Stats = {
  total: number;
  lastWeek: number;
  noExperience: number;
  sources: number;
  bySeniority: Partial<Record<Seniority, number>>;
  byWorkMode: Partial<Record<WorkMode, number>>;
  byState: Array<{ state: string; count: number }>;
  technologies: Array<{ slug: string; label: string; count: number }>;
  companies: Array<{ name: string; count: number }>;
  timeline: Array<{ day: string; count: number }>;
};
