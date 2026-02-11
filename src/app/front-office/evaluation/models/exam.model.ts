export interface ExamQuestion {
  id: number;
  question: string;
  answerCorrection: string;
  points: number;
}

export interface Exam {
  config: any;
  questions: ExamQuestion[];
}
