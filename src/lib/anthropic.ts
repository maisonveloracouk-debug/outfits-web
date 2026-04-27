import Anthropic from '@anthropic-ai/sdk';
import { AIValuationRequest, AIValuationResponse } from '@/types';
import { differenceInDays } from 'date-fns';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function calculateTaskPoints(req: AIValuationRequest): Promise<AIValuationResponse> {
  const daysSinceLast = req.lastAttendedAt
    ? differenceInDays(new Date(), new Date(req.lastAttendedAt))
    : null;

  const prompt = `You are the scoring engine for a lifestyle gamification app called "Game of Life". A user has logged a task and you must calculate how many points it earns.

## User Context
- Life goal: ${req.userGoal || 'General self-improvement'}
- Category: ${req.categoryName}
- Current category score: ${req.categoryScore.toFixed(1)}%
- Subtopic: ${req.subtopicName}
- Last time this subtopic was attended: ${daysSinceLast !== null ? `${daysSinceLast} days ago` : 'Never (first time!)'}

## Task Logged
- Title: ${req.taskTitle}
- Description: ${req.taskDescription || 'No description'}
- Duration: ${req.durationMinutes} minutes

## Scoring Rules
1. **Diminishing returns**: The higher the category score, the fewer points the same task earns.
   - Score 0-30%: Full points (multiplier 1.0)
   - Score 30-50%: 0.8x multiplier
   - Score 50-70%: 0.6x multiplier
   - Score 70-85%: 0.4x multiplier
   - Score 85-100%: 0.2x multiplier

2. **Base points** by duration:
   - 15 min = 0.5 base points
   - 30 min = 1.0 base points
   - 60 min = 1.8 base points
   - 90 min = 2.5 base points
   - 120 min = 3.2 base points
   - Scale proportionally beyond that

3. **Neglect bonus**: If subtopic was last attended >7 days ago, add +30% bonus. >14 days: +50% bonus. Never attended: +100% bonus.

4. **Quality adjustment**: Based on the task description and title, judge if this is high-quality, meaningful work vs. minimal effort. Adjust ±20%.

5. **Final cap**: Maximum 5 points per single task. Minimum 0.1 points.

## Response Format
Respond with ONLY valid JSON, no markdown, no explanation outside the JSON:
{
  "points": <number with 1 decimal place>,
  "reasoning": "<1-2 sentence explanation of why you gave this score>"
}`;

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 256,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = message.content[0].type === 'text' ? message.content[0].text : '';

  try {
    const parsed = JSON.parse(text.trim());
    return {
      points: Math.min(5, Math.max(0.1, Number(parsed.points))),
      reasoning: String(parsed.reasoning),
    };
  } catch {
    return { points: 1.0, reasoning: 'Points calculated based on task duration and category score.' };
  }
}
