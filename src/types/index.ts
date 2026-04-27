export interface Profile {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  goal: string | null;
  cooldown_daily_cap: number;
  onboarding_complete: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  score: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Subtopic {
  id: string;
  category_id: string;
  user_id: string;
  name: string;
  description: string | null;
  importance: number;
  decay_days: number;
  last_attended_at: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  category_id: string | null;
  subtopic_id: string | null;
  title: string;
  description: string | null;
  duration_minutes: number | null;
  points_earned: number;
  ai_reasoning: string | null;
  photo_url: string | null;
  created_at: string;
  categories?: Category;
  subtopics?: Subtopic;
}

export interface DailyPoints {
  id: string;
  user_id: string;
  category_id: string;
  date: string;
  points_earned: number;
}

export interface CheckIn {
  id: string;
  user_id: string;
  checked_in_at: string;
  checked_out_at: string | null;
  notes: string | null;
  duration_minutes: number | null;
}

export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: AchievementRarity;
  condition_type: string;
  condition_value: number | null;
  condition_category: string | null;
  sort_order: number;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
  achievements?: Achievement;
}

export interface AIValuationRequest {
  categoryName: string;
  categoryScore: number;
  subtopicName: string;
  lastAttendedAt: string | null;
  durationMinutes: number;
  taskTitle: string;
  taskDescription: string;
  userGoal: string;
}

export interface AIValuationResponse {
  points: number;
  reasoning: string;
}

export interface CategoryWithDailyPoints extends Category {
  daily_points_today: number;
  subtopics?: Subtopic[];
}
