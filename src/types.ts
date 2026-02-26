export interface Persona {
  id?: number;
  name: string;
  uvp: string;
  expertise: string;
  strengths: string;
  positioning: string;
  target_audience: string;
  tone_description: string;
  keywords: string;
}

export interface TrainingContent {
  id?: number;
  content: string;
  type: string;
  created_at?: string;
}

export interface ContentDraft {
  id?: number;
  title: string;
  body: string;
  type: string;
  status: string;
  scheduled_at?: string;
  created_at?: string;
}

export interface Interaction {
  id?: number;
  user_name: string;
  platform: string;
  content: string;
  sentiment: string;
  response: string;
  status: string;
  created_at?: string;
}

export interface Competitor {
  id?: number;
  name: string;
  strengths: string;
  weaknesses: string;
  strategy: string;
}
