export type EvaluationType = 'QUIZ' | 'EXAM';

export interface EvaluationConfig {
  id?: string;
  title: string;
  duration: number;
  date: Date;
  type: EvaluationType;
  minSuccessScore: number;
  createdAt?: Date;
}
