import type { LessonType } from "@/features/learning/api";

export interface QuizQuestion {
  id: string;
  question_text: string;
  options: { id: string; text: string }[];
  correct_answer: string;
  explanation: string;
  points: number;
}

export interface Lesson {
  id?: string;
  title: string;
  description: string;
  content_type: LessonType;
  content_url: string;
  file_url?: string;
  duration?: number;
  order_index: number;
  is_mandatory?: boolean;
  quiz_questions?: QuizQuestion[];
}

export interface Chapter {
  id?: string;
  title: string;
  order_index: number;
  lessons: Lesson[];
}

export interface CapstoneProjectForm {
  id?: string;
  title: string;
  description: string;
  instructions: string;
  requirements: string[];
  due_date: string;
  file_url?: string;
}

export interface CourseForm {
  title: string;
  description: string;
  requirements: string;
  thumbnail_url: string;
  welcome_video_url: string;
  level: string;
  language: string;
}
